import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, auth } from '../config/firebase';
import { 
  getUnsyncedExpenses, 
  markExpenseAsSynced, 
  hardDeleteExpense, 
  Expense 
} from '../db/database';

const isFirebaseConfigured = (): boolean => {
  return auth && auth.app.options.apiKey !== 'YOUR_API_KEY';
};

export const syncExpensesToCloud = async (): Promise<void> => {
  if (!isFirebaseConfigured()) {
    console.log('Firebase is not configured. Skipping sync.');
    throw new Error('Firebase configuration missing or default. Sync unavailable.');
  }

  try {
    const unsynced = await getUnsyncedExpenses();
    
    if (unsynced.length === 0) {
      console.log('All local records are synchronized.');
      return;
    }

    console.log(`Syncing ${unsynced.length} records to cloud...`);

    for (const expense of unsynced) {
      // 1. Handle deletion sync
      if (expense.isDeleted === 1) {
        try {
          await deleteDoc(doc(db, 'expenses', expense.id));
          await hardDeleteExpense(expense.id);
          console.log(`Successfully synced deletion and removed local entry for expense ${expense.id}`);
        } catch (error) {
          console.error(`Failed to sync deletion for expense ${expense.id}:`, error);
        }
        continue;
      }

      // 2. Handle image and thumbnail uploads
      let cloudImageUrl = expense.cloudImageUrl;
      let cloudThumbnailUrl = expense.thumbnailUrl; // We will use this to sync optimized thumbnail path

      // Upload original image if it exists and hasn't been uploaded to cloud yet
      if (expense.localImagePath && !expense.cloudImageUrl && !expense.localImagePath.startsWith('mock-')) {
        try {
          const response = await fetch(expense.localImagePath);
          const blob = await response.blob();
          
          const filename = expense.localImagePath.substring(expense.localImagePath.lastIndexOf('/') + 1);
          const storageRef = ref(storage, `receipts/${expense.userId}/originals/${filename}`);
          
          await uploadBytes(storageRef, blob);
          cloudImageUrl = await getDownloadURL(storageRef);
        } catch (error) {
          console.error(`Failed to upload original image for expense ${expense.id}:`, error);
        }
      }

      // Upload thumbnail image if it exists and hasn't been uploaded yet
      if (expense.thumbnailUrl && (!expense.cloudImageUrl || expense.thumbnailUrl === expense.localImagePath) && !expense.thumbnailUrl.startsWith('mock-')) {
        try {
          const response = await fetch(expense.thumbnailUrl);
          const blob = await response.blob();
          
          const filename = expense.thumbnailUrl.substring(expense.thumbnailUrl.lastIndexOf('/') + 1);
          const storageRef = ref(storage, `receipts/${expense.userId}/thumbnails/${filename}`);
          
          await uploadBytes(storageRef, blob);
          cloudThumbnailUrl = await getDownloadURL(storageRef);
        } catch (error) {
          console.error(`Failed to upload thumbnail image for expense ${expense.id}:`, error);
        }
      }

      // 3. Upload Expense Document to Firestore
      try {
        const expenseDoc = {
          ...expense,
          cloudImageUrl: cloudImageUrl || null,
          thumbnailUrl: cloudThumbnailUrl || null,
        };
        
        // Remove SQLite specific flags from Cloud Doc
        delete (expenseDoc as any).synced;
        delete (expenseDoc as any).isDeleted;
        
        await setDoc(doc(db, 'expenses', expense.id), expenseDoc);
        
        // 4. Update SQLite status to synced
        await markExpenseAsSynced(expense.id, cloudImageUrl || undefined, cloudThumbnailUrl || undefined);
        console.log(`Successfully synced expense document ${expense.id}`);
      } catch (error) {
        console.error(`Failed to sync document for expense ${expense.id}:`, error);
      }
    }
  } catch (error) {
    console.error('General sync error:', error);
    throw error;
  }
};
