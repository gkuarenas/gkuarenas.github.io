// Cloudflare Worker URL for the GripVT "Request the Manuscript" relay.
// Replace once the Worker is deployed — see telegram-worker/SETUP.md.
const TELEGRAM_WORKER_URL = 'https://manuscript-relay.guillaume-arenas0712.workers.dev/';

// The orange book on the shelf. To change books, edit these three values.
// The cover loads from Open Library by ISBN, so no image is stored in the repo.
const CURRENT_BOOK = {
  title: 'Why Nations Fail',
  authors: 'Daron Acemoglu & James A. Robinson',
  isbn: '9780307719218'
};
