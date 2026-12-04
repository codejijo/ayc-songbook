import { useState, type FormEvent } from 'react';
import { FileText, Headphones, Image as ImageIcon, Plus, Trash2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { extractYouTubeId } from '@/lib/utils';
import {
  PART_LABELS,
  STORAGE_BUCKET,
  SUGGESTED_SONG_TAGS,
  VOICE_PARTS,
} from '@/lib/constants';
import type { ResourceType, Song, SongResource, VoicePart } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

interface PendingUpload {
  tempId: string;
  file: File;
  name: string;
  type: ResourceType;
  part: VoicePart;
}

interface SongFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  song?: Song | null;
  onSaved: (savedSongId: string) => void;
}

function detectResourceType(file: File): ResourceType | null {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    return 'pdf';
  }
  if (file.type.startsWith('image/')) {
    return 'image';
  }
  if (file.type.startsWith('audio/')) {
    return 'audio';
  }
  return null;
}

function renderTypeIcon(type: ResourceType) {
  if (type === 'pdf') return <FileText className="size-4 shrink-0 text-muted-foreground" />;
  if (type === 'image') return <ImageIcon className="size-4 shrink-0 text-muted-foreground" />;
  return <Headphones className="size-4 shrink-0 text-muted-foreground" />;
}

export function SongFormModal({
  open,
  onOpenChange,
  song,
  onSaved,
}: SongFormModalProps) {
  const { user } = useAuth();
  const isEditing = Boolean(song);

  const [title, setTitle] = useState(song?.title ?? '');
  const [composer, setComposer] = useState(song?.composer ?? '');
  const [musicalKey, setMusicalKey] = useState(song?.musical_key ?? '');
  const [youtubeUrl, setYoutubeUrl] = useState(song?.youtube_url ?? '');
  const [tags, setTags] = useState<string[]>(song?.tags ?? []);
  const [customTag, setCustomTag] = useState('');
  const [existingResources, setExistingResources] = useState<SongResource[]>(
    song?.song_resources ?? []
  );
  const [removedResources, setRemovedResources] = useState<SongResource[]>([]);
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [saving, setSaving] = useState(false);

  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const addCustomTag = () => {
    const trimmed = customTag.trim();
    if (!trimmed) return;
    if (!tags.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setTags((prev) => [...prev, trimmed]);
    }
    setCustomTag('');
  };

  const handleFileSelection = (files: FileList | null) => {
    if (!files) return;
    const added: PendingUpload[] = [];

    for (const file of Array.from(files)) {
      const detected = detectResourceType(file);
      if (!detected) {
        toast.error(`Unsupported file type: ${file.name}`);
        continue;
      }
      added.push({
        tempId: crypto.randomUUID(),
        file,
        name: file.name.replace(/\.[^/.]+$/, ''),
        type: detected,
        part: 'main',
      });
    }

    if (added.length > 0) {
      setPendingUploads((prev) => [...prev, ...added]);
    }
  };

  const handleRemoveExisting = (resource: SongResource) => {
    setExistingResources((prev) => prev.filter((r) => r.id !== resource.id));
    setRemovedResources((prev) => [...prev, resource]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      toast.error('Song title is required');
      return;
    }

    const trimmedYoutubeUrl = youtubeUrl.trim();
    if (trimmedYoutubeUrl && !extractYouTubeId(trimmedYoutubeUrl)) {
      toast.error('Please enter a valid YouTube video URL');
      return;
    }

    setSaving(true);
    try {
      let songId = song?.id;

      if (isEditing && songId) {
        const { error } = await supabase
          .from('songs')
          .update({
            title: trimmedTitle,
            composer: composer.trim() || null,
            musical_key: musicalKey.trim() || null,
            youtube_url: trimmedYoutubeUrl || null,
            tags,
          })
          .eq('id', songId);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('songs')
          .insert({
            title: trimmedTitle,
            composer: composer.trim() || null,
            musical_key: musicalKey.trim() || null,
            youtube_url: trimmedYoutubeUrl || null,
            tags,
            created_by: user.id,
          })
          .select('id')
          .single();

        if (error || !data) throw error ?? new Error('Failed to create song');
        songId = data.id;
      }

      // 1. Update part/name on remaining existing resources if changed
      for (const res of existingResources) {
        const original = song?.song_resources?.find((r) => r.id === res.id);
        if (original && (original.part !== res.part || original.name !== res.name)) {
          const { error } = await supabase
            .from('song_resources')
            .update({ part: res.part, name: res.name.trim() || original.name })
            .eq('id', res.id);
          if (error) throw error;
        }
      }

      // 2. Delete removed resources from DB and Storage
      if (removedResources.length > 0) {
        const ids = removedResources.map((r) => r.id);
        const paths = removedResources.map((r) => r.storage_path);
        const { error: dbDelErr } = await supabase
          .from('song_resources')
          .delete()
          .in('id', ids);
        if (dbDelErr) throw dbDelErr;

        await supabase.storage.from(STORAGE_BUCKET).remove(paths);
      }

      // 3. Upload new resources
      for (const item of pendingUploads) {
        const safeName = item.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `songs/${songId}/${crypto.randomUUID()}-${safeName}`;

        const { error: uploadErr } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(storagePath, item.file, {
            contentType: item.file.type || undefined,
            upsert: false,
          });

        if (uploadErr) throw uploadErr;

        const { error: insertResErr } = await supabase
          .from('song_resources')
          .insert({
            song_id: songId,
            name: item.name.trim() || item.file.name,
            type: item.type,
            part: item.part,
            storage_path: storagePath,
            created_by: user.id,
          });

        if (insertResErr) throw insertResErr;
      }

      toast.success(isEditing ? 'Song updated' : 'Song added to songbook');
      onOpenChange(false);
      onSaved(songId!);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save song';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Song' : 'Add New Song'}</DialogTitle>
          <DialogDescription>
            Add song details, occasion tags, and sheet music or audio recordings.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="song-title">Title *</FieldLabel>
              <Input
                id="song-title"
                placeholder="e.g., O Holy Night"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="song-composer">Composer / Arranger</FieldLabel>
                <Input
                  id="song-composer"
                  placeholder="e.g., Adolphe Adam"
                  value={composer}
                  onChange={(e) => setComposer(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="song-key">Musical Key</FieldLabel>
                <Input
                  id="song-key"
                  placeholder="e.g., C Major"
                  value={musicalKey}
                  onChange={(e) => setMusicalKey(e.target.value)}
                />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="song-youtube">YouTube Video Link</FieldLabel>
              <Input
                id="song-youtube"
                type="url"
                placeholder="e.g., https://www.youtube.com/watch?v=..."
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
              />
            </Field>

            <Field>
              <FieldLabel>Tags (Occasion / Category)</FieldLabel>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_SONG_TAGS.map((tag) => {
                  const selected = tags.includes(tag);
                  return (
                    <Badge
                      key={tag}
                      variant={selected ? 'default' : 'outline'}
                      className="cursor-pointer select-none"
                      onClick={() => toggleTag(tag)}
                    >
                      {tag}
                    </Badge>
                  );
                })}
              </div>

              {tags.filter((t) => !SUGGESTED_SONG_TAGS.includes(t as (typeof SUGGESTED_SONG_TAGS)[number])).length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {tags
                    .filter(
                      (t) =>
                        !SUGGESTED_SONG_TAGS.includes(
                          t as (typeof SUGGESTED_SONG_TAGS)[number]
                        )
                    )
                    .map((custom) => (
                      <Badge key={custom} variant="secondary" className="gap-1">
                        {custom}
                        <button
                          type="button"
                          onClick={() => toggleTag(custom)}
                          aria-label={`Remove ${custom}`}
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    ))}
                </div>
              )}

              <div className="mt-1 flex gap-2">
                <Input
                  placeholder="Add custom tag (e.g., Youth Sunday)"
                  value={customTag}
                  onChange={(e) => setCustomTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomTag();
                    }
                  }}
                />
                <Button type="button" variant="outline" onClick={addCustomTag}>
                  <Plus data-icon="inline-start" />
                  Add
                </Button>
              </div>
            </Field>
          </FieldGroup>

          <Separator />

          {/* Resources Section */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-medium">Resources (Images, PDF, Audio)</h3>
                <p className="text-xs text-muted-foreground">
                  Tag each file as All Parts, Soprano, Alto, Tenor, or Bass.
                </p>
              </div>
              <label className="cursor-pointer">
                <input
                  type="file"
                  multiple
                  accept="image/*,application/pdf,.m4a,audio/mp4,audio/x-m4a,audio/mpeg,audio/*"
                  className="hidden"
                  onChange={(e) => {
                    handleFileSelection(e.target.files);
                    e.target.value = '';
                  }}
                />
                <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-input bg-background px-3 text-sm font-medium hover:bg-muted text-nowrap">
                  <Upload className="size-4" />
                  Select Files
                </span>
              </label>
            </div>

            {existingResources.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Existing Resources
                </span>
                {existingResources.map((res) => (
                  <div
                    key={res.id}
                    className="flex flex-wrap items-center gap-2 rounded-lg border p-2"
                  >
                    {renderTypeIcon(res.type)}
                    <Input
                      value={res.name}
                      onChange={(e) =>
                        setExistingResources((prev) =>
                          prev.map((item) =>
                            item.id === res.id ? { ...item, name: e.target.value } : item
                          )
                        )
                      }
                      className="min-w-40 flex-1"
                    />
                    <Select
                      value={res.part}
                      onValueChange={(value) => {
                        if (!value) return;
                        setExistingResources((prev) =>
                          prev.map((item) =>
                            item.id === res.id
                              ? { ...item, part: value as VoicePart }
                              : item
                          )
                        );
                      }}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue>{PART_LABELS[res.part]}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {VOICE_PARTS.map((part) => (
                            <SelectItem key={part} value={part}>
                              {PART_LABELS[part]}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveExisting(res)}
                      aria-label={`Remove ${res.name}`}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {pendingUploads.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  New Files to Upload
                </span>
                {pendingUploads.map((item) => (
                  <div
                    key={item.tempId}
                    className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed p-2"
                  >
                    {renderTypeIcon(item.type)}
                    <Input
                      value={item.name}
                      onChange={(e) =>
                        setPendingUploads((prev) =>
                          prev.map((u) =>
                            u.tempId === item.tempId ? { ...u, name: e.target.value } : u
                          )
                        )
                      }
                      className="min-w-40 flex-1"
                    />
                    <Select
                      value={item.part}
                      onValueChange={(value) => {
                        if (!value) return;
                        setPendingUploads((prev) =>
                          prev.map((u) =>
                            u.tempId === item.tempId
                              ? { ...u, part: value as VoicePart }
                              : u
                          )
                        );
                      }}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue>{PART_LABELS[item.part]}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {VOICE_PARTS.map((part) => (
                            <SelectItem key={part} value={part}>
                              {PART_LABELS[part]}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setPendingUploads((prev) =>
                          prev.filter((u) => u.tempId !== item.tempId)
                        )
                      }
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Song'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
