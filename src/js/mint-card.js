import { sfx } from './sfx.js';

const THEMES = {
  gold: {
    bgTop: '#16140f',
    bgBottom: '#09090b',
    accent: '#fec504',
    secondary: '#38bdf8',
    text: '#f7f5ee',
    muted: 'rgba(247, 245, 238, 0.72)',
    barBg: 'rgba(255, 255, 255, 0.12)',
    label: 'OBSIDIAN GOLD',
  },
  cyan: {
    bgTop: '#0b1824',
    bgBottom: '#07090e',
    accent: '#38bdf8',
    secondary: '#fec504',
    text: '#f7f5ee',
    muted: 'rgba(247, 245, 238, 0.72)',
    barBg: 'rgba(255, 255, 255, 0.12)',
    label: 'CYBER CYAN',
  },
  cream: {
    bgTop: '#f7f5ee',
    bgBottom: '#e9e4d3',
    accent: '#0d0d0d',
    secondary: '#b45309',
    text: '#0d0d0d',
    muted: 'rgba(13, 13, 13, 0.72)',
    barBg: 'rgba(13, 13, 13, 0.14)',
    label: 'STUDIO PAPER',
  },
};

/**
 * Interactive 3D Collectible Card Maker for Page 08 (#lab):
 * - Real-time custom Name/Handle, Superpower/Role presets & local selfie/logo upload
 * - Holographic 3D tilt + pointer specular light sweep (respects reduced-motion)
 * - 1080x1350 Instagram/LinkedIn Story PNG Exporter + native Share/Clipboard invite
 */
export function initMintCardMaker() {
  const root = document.querySelector('[data-mint-root]');
  if (!root) return;

  const nameIn = root.querySelector('[data-mint-name]');
  const roleIn = root.querySelector('[data-mint-role]');
  const photoIn = root.querySelector('[data-mint-photo]');
  const clearPhotoBtn = root.querySelector('[data-mint-clear]');
  const presetBtns = Array.from(root.querySelectorAll('[data-mint-preset]'));
  const themeBtns = Array.from(root.querySelectorAll('[data-mint-theme]'));
  const downloadBtn = root.querySelector('[data-mint-download]');
  const shareBtn = root.querySelector('[data-mint-share]');
  const statusEl = root.querySelector('[data-mint-status]');
  const telemetryEl = document.querySelector('[data-mint-telemetry]');

  const card = root.querySelector('[data-mint-card]');
  const avatarEl = root.querySelector('[data-mint-avatar]');
  const cardNameEl = root.querySelector('[data-mint-card-name]');
  const cardRoleEl = root.querySelector('[data-mint-card-role]');
  const ovrEl = root.querySelector('[data-mint-ovr]');

  const statBars = [0, 1, 2].map((i) => root.querySelector(`[data-mint-stat="${i}"]`));
  const statVals = [0, 1, 2].map((i) => root.querySelector(`[data-mint-stat-val="${i}"]`));

  if (!card || !nameIn || !roleIn) return;

  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let currentTheme = 'gold';
  let uploadedDataUrl = null;
  let currentInitials = 'YN';
  let computedOvr = 99;
  let stats = [94, 97, 92];

  function computeSeed(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) & 0x7fffffff;
    }
    return hash;
  }

  function syncCardState() {
    const cleanName = (nameIn.value.trim() || 'YOUR NAME').toUpperCase();
    const cleanRole = (roleIn.value.trim() || 'DIGITAL BUILDER').toUpperCase();

    cardNameEl.textContent = cleanName;
    cardRoleEl.textContent = cleanRole;

    currentInitials =
      cleanName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join('') || 'YN';

    if (!uploadedDataUrl) {
      avatarEl.innerHTML = '';
      avatarEl.textContent = currentInitials;
    }

    const seed = computeSeed(`${cleanName}|${cleanRole}`);
    stats = [
      86 + (seed % 14),
      88 + ((seed >> 4) % 12),
      85 + ((seed >> 8) % 15),
    ];
    computedOvr = Math.min(99, Math.round((stats[0] + stats[1] + stats[2]) / 3 + 2));

    if (ovrEl) ovrEl.textContent = `${computedOvr} OVR · MYTHIC`;
    stats.forEach((val, idx) => {
      if (statBars[idx]) statBars[idx].style.width = `${val}%`;
      if (statVals[idx]) statVals[idx].textContent = String(val);
    });
  }

  nameIn.addEventListener('input', syncCardState);

  roleIn.addEventListener('input', () => {
    const cur = roleIn.value.trim().toUpperCase();
    presetBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.mintPreset === cur);
    });
    syncCardState();
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.mintPreset || 'FUTURE UNICORN FOUNDER';
      roleIn.value = val;
      presetBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      sfx.playTick(680);
      syncCardState();
    });
  });

  photoIn?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      uploadedDataUrl = reader.result;
      avatarEl.innerHTML = `<img src="${uploadedDataUrl}" alt="Custom uploaded portrait for collectible card">`;
      if (clearPhotoBtn) clearPhotoBtn.hidden = false;
      sfx.playChord();
      if (statusEl) {
        statusEl.textContent = '✓ PORTRAIT LOADED LOCALLY — READY TO EXPORT 1080×1350 STORY PNG';
      }
    };
    reader.readAsDataURL(file);
  });

  clearPhotoBtn?.addEventListener('click', () => {
    uploadedDataUrl = null;
    if (photoIn) photoIn.value = '';
    clearPhotoBtn.hidden = true;
    sfx.playTick(520);
    syncCardState();
    if (statusEl) {
      statusEl.textContent = 'PHOTO CLEARED — USING CUSTOM INITIAL EMBLEM';
    }
  });

  themeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentTheme = btn.dataset.mintTheme || 'gold';
      card.dataset.cardTheme = currentTheme;
      themeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (telemetryEl) {
        telemetryEl.textContent = `EDITION: ${THEMES[currentTheme].label} // 1080×1350 READY`;
      }
      sfx.playTick(currentTheme === 'cyan' ? 760 : currentTheme === 'cream' ? 840 : 640);
    });
  });

  // 3D Holographic tilt & light beam
  card.addEventListener(
    'pointermove',
    (e) => {
      if (prefersReduced()) return;
      const r = card.getBoundingClientRect();
      const nx = (e.clientX - r.left) / Math.max(1, r.width);
      const ny = (e.clientY - r.top) / Math.max(1, r.height);
      card.style.setProperty('--mx', `${(nx * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(ny * 100).toFixed(1)}%`);
      card.style.setProperty('--ry', `${((nx - 0.5) * 16).toFixed(1)}deg`);
      card.style.setProperty('--rx', `${((0.5 - ny) * 12).toFixed(1)}deg`);
    },
    { passive: true }
  );

  card.addEventListener('pointerleave', () => {
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
  });

  function renderStoryCanvasPng() {
    const palette = THEMES[currentTheme] || THEMES.gold;
    const c = document.createElement('canvas');
    c.width = 1080;
    c.height = 1350;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1350);
    bgGrad.addColorStop(0, palette.bgTop);
    bgGrad.addColorStop(1, palette.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Specular spotlight aura
    const aura = ctx.createRadialGradient(540, 410, 40, 540, 410, 520);
    aura.addColorStop(0, currentTheme === 'cream' ? 'rgba(254, 197, 4, 0.25)' : currentTheme === 'cyan' ? 'rgba(56, 189, 248, 0.24)' : 'rgba(254, 197, 4, 0.22)');
    aura.addColorStop(1, 'transparent');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 1080, 1350);

    // Frame border
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, 984, 1254);

    // Top Header
    ctx.fillStyle = palette.accent;
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(`${computedOvr} OVR · MYTHIC // ${palette.label}`, 96, 126);
    ctx.textAlign = 'right';
    ctx.fillText('ED. 2026', 984, 126);
    ctx.textAlign = 'left';

    const drawDetailsAndDownload = () => {
      const displayName = (cardNameEl.textContent || 'YOUR NAME').slice(0, 20);
      const displayRole = (cardRoleEl.textContent || 'DIGITAL BUILDER').slice(0, 32);

      ctx.textAlign = 'center';
      ctx.fillStyle = palette.text;
      ctx.font = '900 84px "Big Shoulders Display", "Arial Black", sans-serif';
      ctx.fillText(displayName, 540, 675);

      ctx.fillStyle = currentTheme === 'gold' ? palette.secondary : palette.accent;
      ctx.font = '600 30px "JetBrains Mono", monospace';
      ctx.fillText(displayRole, 540, 738);
      ctx.textAlign = 'left';

      // Stat bars
      const labels = ['VISION', 'CRAFT', 'SPEED'];
      labels.forEach((lbl, idx) => {
        const y = 840 + idx * 78;
        const val = stats[idx];
        ctx.fillStyle = palette.muted;
        ctx.font = '700 24px "JetBrains Mono", monospace';
        ctx.fillText(lbl, 110, y);

        ctx.fillStyle = palette.barBg;
        ctx.fillRect(245, y - 20, 610, 22);

        ctx.fillStyle = idx === 1 ? palette.secondary : palette.accent;
        ctx.fillRect(245, y - 20, (610 * val) / 100, 22);

        ctx.fillStyle = palette.text;
        ctx.textAlign = 'right';
        ctx.fillText(String(val), 955, y);
        ctx.textAlign = 'left';
      });

      // Footer bar
      ctx.fillStyle = palette.accent;
      ctx.fillRect(96, 1150, 888, 3);

      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillStyle = palette.text;
      ctx.fillText('MINTED @ PARTHIVPTL.VERCEL.APP', 96, 1218);
      ctx.textAlign = 'right';
      ctx.fillStyle = currentTheme === 'cream' ? palette.secondary : palette.accent;
      ctx.fillText('KAVIQ ARCHIVE', 984, 1218);
      ctx.textAlign = 'left';

      const slug = displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'creator';
      const link = document.createElement('a');
      link.download = `${slug}-collectible-card.png`;
      link.href = c.toDataURL('image/png');
      link.click();
    };

    if (uploadedDataUrl) {
      const im = new Image();
      im.onload = () => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(540, 385, 172, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(im, 368, 213, 344, 344);
        ctx.restore();

        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(540, 385, 172, 0, Math.PI * 2);
        ctx.stroke();
        drawDetailsAndDownload();
      };
      im.onerror = drawDetailsAndDownload;
      im.src = uploadedDataUrl;
    } else {
      // Draw stylized circular initials badge when no portrait uploaded
      ctx.fillStyle = currentTheme === 'cream' ? 'rgba(13, 13, 13, 0.08)' : 'rgba(254, 197, 4, 0.14)';
      ctx.beginPath();
      ctx.arc(540, 385, 168, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = palette.accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 120px "Big Shoulders Display", "Arial Black", sans-serif';
      ctx.fillText(currentInitials, 540, 392);
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      drawDetailsAndDownload();
    }
  }

  downloadBtn?.addEventListener('click', () => {
    sfx.playChord();
    renderStoryCanvasPng();
    if (statusEl) {
      statusEl.textContent = '✓ EXPORTED 1080×1350 COLLECTIBLE STORY PNG WITH PARTHIVPTL.VERCEL.APP';
    }
  });

  shareBtn?.addEventListener('click', async () => {
    sfx.playTick(760);
    const shareText = `Just minted my ${computedOvr} OVR "${cardRoleEl.textContent}" card on https://parthivptl.vercel.app/#lab — try minting yours!`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Parthiv.dev — Collectible Card Maker',
          text: shareText,
          url: 'https://parthivptl.vercel.app/#lab',
        });
        if (statusEl) statusEl.textContent = '✓ SHARED VIA DEVICE SHARE SHEET!';
        return;
      } catch {
        // Fallback smoothly to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      if (statusEl) statusEl.textContent = '✓ INVITE TEXT + LINK COPIED FOR WHATSAPP, IG OR X!';
    } catch {
      if (statusEl) statusEl.textContent = 'SHARE LINK: HTTPS://PARTHIVPTL.VERCEL.APP/#LAB';
    }
  });

  syncCardState();
}
