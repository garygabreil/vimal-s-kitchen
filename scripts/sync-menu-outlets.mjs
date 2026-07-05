import { initializeApp } from 'firebase/app';
import { addDoc, collection, getDocs, getFirestore } from 'firebase/firestore';

const OUTLETS = ['grill-land', 'vimals-kitchen'];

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
const docs = existing.docs.map((d) => ({ id: d.id, ...d.data() }));

if (!docs.length) {
  console.log('No menu items found. Run "npm run seed:menu" first.');
  process.exit(0);
}

const keys = new Set(
  docs.map((d) => `${String(d.name).trim().toLowerCase()}|${d.outlet ?? 'vimals-kitchen'}`),
);

const templates = new Map();
for (const doc of docs) {
  const nameKey = String(doc.name).trim().toLowerCase();
  if (!templates.has(nameKey)) {
    templates.set(nameKey, { name: doc.name, price: doc.price });
  }
}

const now = Date.now();
let added = 0;

for (const [nameKey, template] of templates) {
  for (const outlet of OUTLETS) {
    const key = `${nameKey}|${outlet}`;
    if (keys.has(key)) continue;

    await addDoc(menuRef, {
      name: template.name,
      price: template.price,
      outlet,
      createdAt: now + added,
    });
    keys.add(key);
    added++;
    if (added % 20 === 0) {
      console.log(`Added ${added} missing outlet copies…`);
    }
  }
}

const finalCount = (await getDocs(menuRef)).size;
console.log(`Done — added ${added} document(s). menuItems now has ${finalCount} total.`);
