import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp } from 'firebase/app';
import { addDoc, collection, getDocs, getFirestore } from 'firebase/firestore';

const OUTLETS = ['grill-land', 'vimals-kitchen'];

const __dirname = dirname(fileURLToPath(import.meta.url));
const items = JSON.parse(readFileSync(join(__dirname, 'menu-seed.json'), 'utf8'));

const firebaseConfig = {
  apiKey: 'AIzaSyB8Or_OE3kHZ9ErLgfmOjmEJE9jDOzb20I',
  authDomain: 'vimal-s-kitchen.firebaseapp.com',
  projectId: 'vimal-s-kitchen',
  storageBucket: 'vimal-s-kitchen.firebasestorage.app',
  messagingSenderId: '1067633244423',
  appId: '1:1067633244423:web:23a6f7e8ebec7c95e9ada2',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const menuRef = collection(db, 'menuItems');

const existing = await getDocs(menuRef);
if (!existing.empty) {
  console.log(`menuItems already has ${existing.size} document(s).`);
  console.log('Run "npm run seed:menu:sync" to add missing outlet copies, or delete the collection to re-seed.');
  process.exit(0);
}

const now = Date.now();
let added = 0;
const total = items.length * OUTLETS.length;

for (const outlet of OUTLETS) {
  for (const item of items) {
    await addDoc(menuRef, {
      name: item.name,
      price: item.price,
      outlet,
      createdAt: now + added,
    });
    added++;
    if (added % 20 === 0) {
      console.log(`Added ${added}/${total}…`);
    }
  }
}

console.log(`Done — seeded ${added} menu items (${items.length} per outlet) into vimal-s-kitchen/menuItems.`);
