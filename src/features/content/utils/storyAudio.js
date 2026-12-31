/** Keep each story audio track aligned to the editor/reader playhead. */
export function audioTrackDurationMs(track, measuredDurations = {}) {
  const stored = Number(track?.durationMs);
  const measured = Number(measuredDurations?.[track?.id]);
  return Number.isFinite(stored) && stored > 0 ? stored : Number.isFinite(measured) && measured > 0 ? measured : 0;
}

export function normalizeStoryAudioTracks(tracks = []) {
  let nextStartMs = 0;
  return (Array.isArray(tracks) ? tracks : []).map((track, index) => {
    const startMs = Number.isFinite(Number(track.startMs)) && Number(track.startMs) >= 0 ? Number(track.startMs) : nextStartMs;
    const durationMs = Number(track.durationMs) > 0 ? Number(track.durationMs) : 3000;
    nextStartMs = Math.max(nextStartMs, startMs + durationMs);
    const normalizedTrack = { ...track };
    delete normalizedTrack.trimStartMs;
    return {
      ...normalizedTrack,
      id: track.id || `legacy-audio-${index + 1}`,
      startMs,
      volume: Number.isFinite(Number(track.volume)) ? Number(track.volume) : 1,
    };
  });
}

export function compactAudioFilename(value, maxLength = 20) {
  const filename = String(value || "");
  if (filename.length <= maxLength) return filename;

  const extensionIndex = filename.lastIndexOf(".");
  const hasExtension = extensionIndex > 0 && filename.length - extensionIndex <= 8;
  const stem = hasExtension ? filename.slice(0, extensionIndex) : filename;
  const extension = hasExtension ? filename.slice(extensionIndex) : "";
  const suffix = hasExtension ? `${stem.slice(-2)}${extension}` : filename.slice(-5);
  const prefixLength = Math.max(5, maxLength - suffix.length - 3);
  return `${filename.slice(0, prefixLength)}...${suffix}`;
}

function reportAudioFailure(players, track, player, name, onError, reason) {
  // A rejected play() may arrive after navigation or after a retry.
  if (!onError || players.get(track.id) !== player) return;
  players.delete(track.id);
  releasePlayer(player);
  onError(name || track.name || "Âm thanh", track.id, reason);
}

function seekAudio(player, seconds) {
  if (!player.readyState) {
    player.dataset.storySeek = String(seconds);
    return;
  }
  const target = Number.isFinite(player.duration) ? Math.min(seconds, player.duration) : seconds;
  if (Math.abs(player.currentTime - target) < 0.01) return;
  try { player.currentTime = target; } catch { /* A later playback tick can retry. */ }
}

export function syncStoryAudio(players, tracks = [], assets = [], timeMs = 0, isPlaying = false, onError, onDuration, muted = false) {
  const assetById = new Map(assets.map((asset) => [asset.id, asset]));
  const liveIds = new Set(tracks.map((track) => track.id));
  for (const [id, player] of players) {
    const track = tracks.find((item) => item.id === id);
    const asset = track && assetById.get(track.assetId);
    if (!liveIds.has(id) || !asset?.url || player.dataset.storyAssetUrl !== asset.url) {
      releasePlayer(player);
      players.delete(id);
    }
  }

  for (const track of tracks) {
    const asset = assetById.get(track.assetId);
    if (!asset?.url) continue;
    let player = players.get(track.id);
    if (!player) {
      player = new Audio(asset.url);
      player.preload = "metadata";
      player.dataset.storyAssetUrl = asset.url;
      player.dataset.storyDurationReported = "false";
      player.dataset.storyPendingPlay = "false";
      player.onerror = () => reportAudioFailure(players, track, player, asset.name, onError);
      player.onloadedmetadata = () => {
        if (player.dataset.storySeek != null) {
          seekAudio(player, Number(player.dataset.storySeek));
          delete player.dataset.storySeek;
        }
        if (Number.isFinite(player.duration) && player.duration > 0 && player.dataset.storyDurationReported !== "true") {
          player.dataset.storyDurationReported = "true";
          onDuration?.(track.id, Math.round(player.duration * 1000));
        }
      };
      players.set(track.id, player);
    }

    const startMs = Math.max(0, Number(track.startMs) || 0);
    const sourceDurationMs = Number(asset.duration) > 0 ? Number(asset.duration) * 1000 : Number(player.duration) > 0 ? player.duration * 1000 : 0;
    const requestedDurationMs = Number(track.durationMs) > 0 ? Number(track.durationMs) : sourceDurationMs;
    const endMs = startMs + Math.min(
      requestedDurationMs > 0 ? requestedDurationMs : Infinity,
      player.duration > 0 ? player.duration * 1000 : Infinity,
    );
    const beforeTrack = timeMs < startMs;
    const afterTrack = timeMs >= endMs;
    const expectedSeconds = Math.max(0, timeMs - startMs) / 1000;
    player.volume = Math.max(0, Math.min(1, Number.isFinite(Number(track.volume)) ? Number(track.volume) : 1));
    player.muted = muted;

    if (!isPlaying || beforeTrack || afterTrack) {
      player.pause();
      player.dataset.storyPendingPlay = "false";
      if (!isPlaying || beforeTrack) {
        const target = Math.min(expectedSeconds, (endMs - startMs) / 1000);
        player.dataset.storyNeedsSeek = String(Math.abs(player.currentTime - target) > 0.4);
        seekAudio(player, target);
      }
      continue;
    }
    // Some servers return the full file for every range. Do not keep restarting at zero.
    const noRange = player.readyState >= 3 &&
      (!player.seekable.length || player.seekable.end(player.seekable.length - 1) === 0);
    if (onError && player.readyState >= 3 && !player.seeking && player.dataset.storyNeedsSeek === "true") {
      delete player.dataset.storyNeedsSeek;
      if (noRange && Math.abs(player.currentTime - expectedSeconds) > 0.4) {
        reportAudioFailure(players, track, player, asset.name, onError, "unseekable");
        continue;
      }
    }
    if (player.paused && player.dataset.storyPendingPlay !== "true") {
      seekAudio(player, expectedSeconds);
      player.dataset.storyPendingPlay = "true";
      player.play().then(() => { player.dataset.storyPendingPlay = "false"; }).catch((error) => {
        player.dataset.storyPendingPlay = "false";
        if (error?.name !== "AbortError") reportAudioFailure(players, track, player, asset.name, onError);
      });
    } else if (!player.paused && !noRange && player.readyState && Math.abs(player.currentTime - expectedSeconds) > 0.4) {
      seekAudio(player, expectedSeconds);
    }
  }
}

export function stopStoryAudio(players) {
  for (const player of players.values()) releasePlayer(player);
  players.clear();
}

function releasePlayer(player) {
  player.onerror = null;
  player.onloadedmetadata = null;
  player.pause();
  player.removeAttribute?.("src");
  player.load?.();
}
