// ============================================================
// ByLian AI – Image Generation Prompt Builder
// DALL-E prompt engineering untuk semua jenis image generation
// ============================================================

/**
 * Build optimal DALL-E prompt dari input pengguna.
 * Teknik: prompt injection untuk sisi system, enhancement di sisi prompt.
 * @param {string} type - Jenis image: 'general' | 'logo' | 'thumbnail' | 'avatar' | 'art'
 * @param {Object} params - Parameter user input
 * @returns {Object} - { dallePrompt, negativePrompt, size, quality }
 */
function buildImagePrompt(type, params) {
  const builders = {
    general: buildGeneralImagePrompt,
    logo: buildLogoPrompt,
    thumbnail: buildThumbnailPrompt,
    avatar: buildAvatarPrompt,
    art: buildArtPrompt,
    edit: buildEditPrompt,
    upscale: buildUpscalePrompt,
  };

  const builder = builders[type] || buildGeneralImagePrompt;
  return builder(params);
}

function buildGeneralImagePrompt({ description, style = 'realistic', quality = 'hd', size = '1024x1024' }) {
  const styleModifiers = {
    realistic: 'photorealistic, high resolution, 8K quality, professional photography',
    cartoon: 'cartoon style, colorful, fun, illustration',
    anime: 'anime style, Japanese animation, detailed artwork',
    watercolor: 'watercolor painting, soft colors, artistic, painterly style',
    oil_painting: 'oil painting style, rich colors, textured canvas, fine art',
    minimalist: 'minimalist design, clean lines, simple, modern',
    cyberpunk: 'cyberpunk aesthetic, neon colors, futuristic, dark atmosphere',
    flat: 'flat design, vector art style, clean, professional',
  };

  const enhancedPrompt = `${description}, ${styleModifiers[style] || styleModifiers.realistic}, masterpiece quality, trending on ArtStation`;
  
  return {
    type: 'dall-e',
    prompt: enhancedPrompt,
    size: size || '1024x1024',
    quality: quality || 'hd',
    n: 1,
  };
}

function buildLogoPrompt({ brandName, style = 'modern', industry, colors }) {
  return {
    type: 'dall-e',
    prompt: `Professional logo design for "${brandName}" ${industry ? `in ${industry} industry` : ''}, ${style} style, ${colors ? `color palette: ${colors}` : 'clean colors'}, vector art, minimalist, transparent background simulation, highly scalable, professional brand identity, centered composition`,
    size: '1024x1024',
    quality: 'hd',
    n: 1,
  };
}

function buildThumbnailPrompt({ title, style = 'youtube', emotion = 'excitement' }) {
  const emotionStyles = {
    excitement: 'dynamic, energetic, bold colors, dramatic lighting',
    professional: 'clean, corporate, trustworthy, polished',
    mystery: 'dark, intriguing, moody lighting, dramatic shadows',
    friendly: 'warm colors, inviting, approachable, cheerful',
  };

  return {
    type: 'dall-e',
    prompt: `Eye-catching ${style} thumbnail for "${title}", ${emotionStyles[emotion] || emotionStyles.excitement}, 16:9 ratio composition, readable from small size, text placeholder area on left, vibrant colors, high contrast, professional design, thumbnail-optimized`,
    size: '1792x1024',
    quality: 'hd',
    n: 1,
  };
}

function buildAvatarPrompt({ description, gender, style = 'professional', background = 'gradient' }) {
  return {
    type: 'dall-e',
    prompt: `Portrait avatar of ${description}${gender ? ` (${gender})` : ''}, ${style} style, ${background} background, high quality, centered face, suitable for profile picture, friendly expression, professional presentation, digital art`,
    size: '1024x1024',
    quality: 'hd',
    n: 1,
  };
}

function buildArtPrompt({ description, artStyle, artist, mood }) {
  const moodModifiers = {
    serene: 'peaceful, calm, harmonious colors, tranquil',
    dramatic: 'high contrast, dynamic composition, intense',
    whimsical: 'playful, magical, fantastical, creative',
    melancholic: 'muted colors, introspective, emotional depth',
  };

  return {
    type: 'dall-e',
    prompt: `${description}, ${artStyle || 'digital art'} style${artist ? `, inspired by ${artist}` : ''}, ${moodModifiers[mood] || ''}, masterpiece, highly detailed, award-winning art, 4K resolution, trending on ArtStation and Behance`,
    size: '1024x1024',
    quality: 'hd',
    n: 1,
  };
}

function buildEditPrompt({ originalDescription, instruction }) {
  return {
    type: 'edit',
    prompt: instruction,
    n: 1,
    size: '1024x1024',
  };
}

function buildUpscalePrompt({ description }) {
  return {
    type: 'upscale',
    prompt: `High resolution, upscaled, enhanced details of: ${description}`,
    size: '1024x1024',
    quality: 'hd',
    n: 1,
  };
}

module.exports = { buildImagePrompt };
