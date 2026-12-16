// Only copy public HTML links on request. No file sharing or third-party scripts.
function addCopyLink(container, url, label, text = 'Copy link') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy-link';
  button.textContent = text;
  button.setAttribute('aria-label', text + ' to ' + label);
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  status.className = 'copy-status';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Link copied';
    } catch {
      status.textContent = 'Copy this link: ' + url;
    }
  });
  container.append(button, status);
}
const page = document.querySelector('link[rel="canonical"]').href;
const share = document.querySelector('#share .actions');
if (share) addCopyLink(share, page, 'the Beginner’s Packet for your teacher');
for (const sheet of document.querySelectorAll('.library article[id]')) {
  const title = sheet.querySelector('h3');
  const guide = title.querySelector('a');
  const url = guide ? new URL(guide.getAttribute('href'), page).href : page + '#' + sheet.id;
  const rows = sheet.querySelectorAll('.resource-actions');
  const text = rows.length > 1 ? 'Copy link for both sizes' : 'Copy link';
  addCopyLink(rows[rows.length - 1], url, title.textContent, text);
}
