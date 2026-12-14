// Load photos (change the IDs in index.html, or set src directly for your own photos)
document.querySelectorAll('img[data-photo]').forEach(img => {
  img.src = `https://images.unsplash.com/photo-${img.dataset.photo}?w=900&q=75&auto=format&fit=crop`;
});