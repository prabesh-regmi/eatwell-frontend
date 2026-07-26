export function VimeoEmbed({ vimeoId, title }: { vimeoId: string; title?: string }) {
  const clean = vimeoId.replace(/\D/g, "") || vimeoId;
  return (
    <div className="aspect-video w-full overflow-hidden rounded-md border bg-black">
      <iframe
        title={title ?? "Video"}
        src={`https://player.vimeo.com/video/${clean}`}
        className="h-full w-full"
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}
