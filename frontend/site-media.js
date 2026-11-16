async function loadSiteImage(image, mediaKey) {
  const response = await fetch(`/api/media/${encodeURIComponent(mediaKey)}?v=${Date.now()}`);
  if (response.status === 204) return;
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const objectUrl = URL.createObjectURL(await response.blob());
  const releaseObjectUrl = () => URL.revokeObjectURL(objectUrl);
  image.addEventListener('load', releaseObjectUrl, { once: true });
  image.addEventListener('error', releaseObjectUrl, { once: true });
  image.src = objectUrl;
}
