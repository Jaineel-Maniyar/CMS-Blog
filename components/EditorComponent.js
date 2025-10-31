"use client";

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';

export default function EditorComponent({ initialData, onSave, onCancel }) {
  const editorRef = useRef(null);
  const [editorInstance, setEditorInstance] = useState(null);
  const [title, setTitle] = useState(initialData?.title || '');
  const [tags, setTags] = useState(initialData?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let editor = null;

    const initEditor = async () => {
      const EditorJS = (await import('@editorjs/editorjs')).default;
      const Header = (await import('@editorjs/header')).default;
      const List = (await import('@editorjs/list')).default;
      const Code = (await import('@editorjs/code')).default;
      const Quote = (await import('@editorjs/quote')).default;
      const Checklist = (await import('@editorjs/checklist')).default;
      const Paragraph = (await import('@editorjs/paragraph')).default;
      const ImageTool = (await import('@editorjs/image')).default;

      if (editorRef.current) {
        editor = new EditorJS({
          holder: editorRef.current,
          placeholder: 'Start writing your story...',
          data: initialData?.content || undefined,
          tools: {
            header: {
              class: Header,
              config: {
                placeholder: 'Enter a header',
                levels: [1, 2, 3, 4],
                defaultLevel: 2
              }
            },
            paragraph: {
              class: Paragraph,
              inlineToolbar: true,
            },
            list: {
              class: List,
              inlineToolbar: true,
            },
            code: {
              class: Code,
              placeholder: 'Enter code here'
            },
            quote: {
              class: Quote,
              inlineToolbar: true,
              config: {
                quotePlaceholder: 'Enter a quote',
                captionPlaceholder: 'Quote author',
              },
            },
            checklist: {
              class: Checklist,
              inlineToolbar: true,
            },
            image: {
              class: ImageTool,
              config: {
                endpoints: {
                  byFile: '/api/upload/image',
                  byUrl: '/api/upload/image-url',
                },
                field: 'image',
                types: 'image/*',
                additionalRequestHeaders: {
                  'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('token') : ''}`,
                },
              }
            },
          },
          onReady: () => {
            setEditorInstance(editor);
          },
        });
      }
    };

    initEditor();

    return () => {
      if (editor && editor.destroy) {
        editor.destroy();
      }
    };
  }, []);

  const handleSave = async () => {
    if (!editorInstance) return;
    if (!title.trim()) {
      alert('Please enter a title');
      return;
    }

    setIsSaving(true);

    try {
      const outputData = await editorInstance.save();
      
      const postData = {
        title: title.trim(),
        content: outputData,
        tags: tags
      };

      await onSave(postData);
    } catch (error) {
      console.error('Saving failed:', error);
      alert('Failed to save post');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  return (
    <div className="space-y-6">
      {/* Title Input */}
      <div>
        <Label htmlFor="post-title">Title</Label>
        <Input
          id="post-title"
          placeholder="Enter your post title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="text-2xl font-bold border-0 px-0 focus-visible:ring-0"
        />
      </div>

      {/* Tags Input */}
      <div>
        <Label htmlFor="post-tags">Tags</Label>
        <div className="flex gap-2 mb-2">
          <Input
            id="post-tags"
            placeholder="Add a tag"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
          />
          <Button type="button" variant="outline" onClick={handleAddTag}>
            Add
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
              <button
                onClick={() => handleRemoveTag(tag)}
                className="ml-2 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      </div>

      {/* Editor */}
      <div>
        <Label>Content</Label>
        <div 
          ref={editorRef} 
          className="min-h-[400px] border rounded-lg p-4 bg-background"
        />
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? 'Saving...' : initialData ? 'Update Post' : 'Publish Post'}
        </Button>
      </div>
    </div>
  );
}
