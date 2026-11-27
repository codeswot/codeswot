import { Client, Databases, Storage } from 'node-appwrite';

const APPWRITE_ENDPOINT = 'https://fra.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = '6a11d6f6003a6469d464';
const APPWRITE_API_KEY = process.env.APPWRITE_API_KEY ?? '';

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID)
  .setKey(APPWRITE_API_KEY);

const databases = new Databases(client);
const storage = new Storage(client);

async function list() {
  console.log('Fetching databases...');
  const dbList = await databases.list();
  console.log(dbList);

  console.log('\nFetching buckets...');
  const bucketList = await storage.listBuckets();
  console.log(bucketList);
}

list().catch(console.error);
