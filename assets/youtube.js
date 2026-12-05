'use strict';

// Keep the original tap on mobile so the OS can hand the HTTPS link to YouTube.
// iPadOS can identify itself as a Mac when requesting the desktop site.
var mobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (mobileDevice) {
  document.querySelectorAll('.playlists a[target="_blank"]').forEach(function (link) {
    link.removeAttribute('target');
  });
}
