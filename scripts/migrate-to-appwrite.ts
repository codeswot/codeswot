import { Client, Databases, Storage, ID } from 'node-appwrite';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import { config } from 'dotenv';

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

const APPWRITE_ENDPOINT = 'https://fra.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = '6a11d6f6003a6469d464';
const APPWRITE_API_KEY = process.env.APPWRITE_API_KEY ?? '';

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID)
  .setKey(APPWRITE_API_KEY);

const databases = new Databases(client);
const storage = new Storage(client);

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

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function getType(value: any) {
  if (value === null || value === undefined) return 'string'; // Default to string if null
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'integer' : 'double';
  }
  return 'string';
}

async function exportFirebaseData() {
  console.log('Fetching Firebase data...');
  const exportData: Record<string, any[]> = {};

  for (const collectionName of COLLECTIONS) {
    try {
      const querySnapshot = await getDocs(collection(db, collectionName));
      exportData[collectionName] = [];

      for (const doc of querySnapshot.docs) {
        const data = doc.data();
        if (collectionName === 'chats') {
          const messagesSnapshot = await getDocs(collection(db, `chats/${doc.id}/messages`));
          const messages = messagesSnapshot.docs.map((mDoc) => ({
            id: mDoc.id,
            ...mDoc.data(),
            chatId: doc.id,
          }));
          data.messages = messages;
        }
        exportData[collectionName].push({
          id: doc.id,
          ...data,
        });
      }
      console.log(`Fetched ${exportData[collectionName].length} docs from ${collectionName}`);
    } catch (e) {
      console.error(`Error fetching collection ${collectionName}:`, e);
    }
  }
  return exportData;
}

async function migrate() {
  const data = await exportFirebaseData();

  // 1. Storage Bucket
  console.log('Using existing Storage Bucket: codeswot');

  // 2. Database
  const DB_ID = 'default';
  console.log(`Using existing Database: ${DB_ID}`);

  // 3. Process Collections
  // We will separate messages into their own collection
  if (data.chats) {
    data.messages = [];
    data.chats.forEach((chat) => {
      if (chat.messages) {
        data.messages.push(...chat.messages);
        delete chat.messages; // remove from chat object
      }
    });
  }

  for (const [collectionName, documents] of Object.entries(data)) {
    if (documents.length === 0) continue;

    console.log(`Processing collection: ${collectionName}`);

    let appwriteCollectionId = collectionName;

    // Create Collection
    try {
      await databases.createCollection(DB_ID, appwriteCollectionId, appwriteCollectionId);
      console.log(`Created collection: ${appwriteCollectionId}`);
    } catch (e: any) {
      if (e.code !== 409) {
        console.error(`Error creating collection ${appwriteCollectionId}:`, e);
        continue;
      }
    }

    // Infer schema
    const attributes: Record<string, string> = {};
    for (const doc of documents) {
      for (const [key, value] of Object.entries(doc)) {
        if (key === 'id') continue;
        const type = getType(value);
        if (!attributes[key]) {
          attributes[key] = type;
        } else if (attributes[key] !== type && type === 'string') {
          attributes[key] = 'string';
        }
      }
    }

    // Create Attributes
    for (const [key, type] of Object.entries(attributes)) {
      try {
        switch (type) {
          case 'string':
            await databases.createStringAttribute(DB_ID, appwriteCollectionId, key, 1000000, false);
            break;
          case 'integer':
            await databases.createIntegerAttribute(DB_ID, appwriteCollectionId, key, false);
            break;
          case 'double':
            await databases.createFloatAttribute(DB_ID, appwriteCollectionId, key, false);
            break;
          case 'boolean':
            await databases.createBooleanAttribute(DB_ID, appwriteCollectionId, key, false);
            break;
          case 'array':
            await databases.createStringAttribute(
              DB_ID,
              appwriteCollectionId,
              key,
              1000000,
              false,
              undefined,
              true,
            );
            break;
        }
      } catch (e: any) {
        if (e.code !== 409) {
          console.error(`Error creating attribute ${key} for ${appwriteCollectionId}:`, e.message);
        }
      }
    }

    console.log(`Waiting for attributes to be ready for ${appwriteCollectionId}...`);
    await sleep(5000); // give appwrite time to provision attributes

    // Insert Documents
    console.log(`Inserting documents for ${appwriteCollectionId}...`);
    for (const doc of documents) {
      const docId = doc.id;
      const insertData = { ...doc };
      delete insertData.id;

      // Sanitize data
      for (const key of Object.keys(insertData)) {
        if (attributes[key] === 'array' && Array.isArray(insertData[key])) {
          insertData[key] = insertData[key].map((item: any) =>
            typeof item === 'object' ? JSON.stringify(item) : String(item),
          );
        }
      }

      for (const key of Object.keys(insertData)) {
        if (
          insertData[key] &&
          typeof insertData[key] === 'object' &&
          insertData[key].seconds !== undefined
        ) {
          insertData[key] = new Date(insertData[key].seconds * 1000).toISOString();
        } else if (
          insertData[key] &&
          typeof insertData[key] === 'object' &&
          !Array.isArray(insertData[key])
        ) {
          insertData[key] = JSON.stringify(insertData[key]);
        }
      }

      try {
        await databases.createDocument(DB_ID, appwriteCollectionId, docId, insertData);
      } catch (e: any) {
        if (e.code === 409) {
          // Already exists
        } else {
          console.error(`Error inserting doc ${docId} in ${appwriteCollectionId}:`, e.message);
        }
      }
    }
    console.log(`Finished ${appwriteCollectionId}.`);
  }

  console.log('Migration complete!');
  process.exit(0);
}

migrate().catch(console.error);
