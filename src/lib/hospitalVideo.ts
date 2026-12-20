// Rebuild the embed from the ID so pasted parameters cannot enable autoplay.
export function hospitalVideoEmbed(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    let id;
    switch (url.host) {
      case "youtu.be":
        id = url.pathname.slice(1);
        break;
      case "youtube.com":
      case "www.youtube.com":
      case "www.youtube-nocookie.com":
        id = url.pathname === "/watch" ? url.searchParams.get("v") : url.pathname.match(/^\/embed\/([^/]+)$/)?.[1];
        break;
    }
    return id && /^[\w-]{11}$/.test(id) ? "https://www.youtube-nocookie.com/embed/" + id : null;
  } catch {
    return null;
  }
}
