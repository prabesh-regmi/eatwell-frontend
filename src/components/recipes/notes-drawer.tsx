"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { Note } from "@/lib/api/types";

export function NotesDrawer({
  recipeId,
  open,
  onOpenChange,
}: {
  recipeId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const qc = useQueryClient();
  const [body, setBody] = useState("");

  const notes = useQuery({
    queryKey: ["notes", recipeId],
    queryFn: () => apiFetch<Note[]>(`/notes?recipe_id=${encodeURIComponent(recipeId)}`),
    enabled: open && Boolean(recipeId),
  });

  const create = useMutation({
    mutationFn: () =>
      apiFetch<Note>("/notes", {
        method: "POST",
        body: JSON.stringify({ recipe_id: recipeId, body }),
      }),
    onSuccess: async () => {
      setBody("");
      await qc.invalidateQueries({ queryKey: ["notes", recipeId] });
      toast.success("Note saved");
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Failed to save note"),
  });

  const remove = useMutation({
    mutationFn: (noteId: string) => apiFetch(`/notes/${noteId}`, { method: "DELETE" }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["notes", recipeId] });
      toast.success("Note deleted");
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Failed to delete"),
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Recipe notes</SheetTitle>
          <SheetDescription>Private notes for this recipe.</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-4">
          <div className="space-y-2">
            <Label htmlFor="note-body">New note</Label>
            <Textarea
              id="note-body"
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write a note…"
            />
            <Button
              disabled={!body.trim() || create.isPending}
              onClick={() => create.mutate()}
            >
              {create.isPending ? "Saving…" : "Add note"}
            </Button>
          </div>
          <ul className="space-y-3">
            {(notes.data ?? []).map((n) => (
              <li key={n.id} className="rounded-lg border bg-white p-3 text-sm">
                <p className="whitespace-pre-wrap">{n.body}</p>
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{new Date(n.updated_at).toLocaleString()}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-destructive"
                    onClick={() => remove.mutate(n.id)}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            ))}
            {!notes.isLoading && (notes.data?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">No notes yet.</p>
            ) : null}
          </ul>
        </div>
      </SheetContent>
    </Sheet>
  );
}
