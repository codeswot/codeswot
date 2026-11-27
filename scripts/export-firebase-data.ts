import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import { config } from 'dotenv';

// Load environment variables from .env
config({ path: '.env' });

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  ...(process.env.NEXT_PUBLIC_DATABASE_URL
    ? { databaseURL: process.env.NEXT_PUBLIC_DATABASE_URL }
    : {}),
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const COLLECTIONS = [
  'codeswot',
  'quotes',
  'mentors',
  'experience',
  'techs',
  'projects',
  'contacts',
  'visitors',
  'project_views',
  'section_views',
  'link_clicks',
  'chats',
];

async function exportData() {
  console.log('Starting Firebase data export...');
  const exportData: Record<string, any[]> = {};

  for (const collectionName of COLLECTIONS) {
    console.log(`Exporting collection: ${collectionName}`);
    try {
      const querySnapshot = await getDocs(collection(db, collectionName));
      exportData[collectionName] = [];

      for (const doc of querySnapshot.docs) {
        const data = doc.data();

        // Handle subcollections for 'chats'
        if (collectionName === 'chats') {
          const messagesSnapshot = await getDocs(collection(db, `chats/${doc.id}/messages`));
          const messages = messagesSnapshot.docs.map((mDoc) => ({ id: mDoc.id, ...mDoc.data() }));
          data.messages = messages;
        }

        exportData[collectionName].push({
          id: doc.id,
          ...data,
        });
      }
      console.log(`Exported ${exportData[collectionName].length} documents from ${collectionName}`);
    } catch (e) {
      console.error(`Error exporting collection ${collectionName}:`, e);
    }
  }

  // Ensure output directory exists
  try {
    mkdirSync('scripts');
  } catch (e) {}

  const outputPath = join('scripts', 'firebase-export.json');
  writeFileSync(outputPath, JSON.stringify(exportData, null, 2));
  console.log(`\nExport complete! Data written to ${outputPath}`);
  process.exit(0);
}

exportData().catch(console.error);
