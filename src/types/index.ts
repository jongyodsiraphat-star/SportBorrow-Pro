export interface Equipment {
  id: string;
  name: string;
  category: string;
  totalQuantity: number;
  availableQuantity: number;
  image: string;
  location: string;
}

export type RecordStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'RETURN_PENDING'
  | 'REJECTED'
  | 'RETURNED';

export interface BorrowRecord {
  recordId: string;
  itemId: string;
  itemName: string;
  isCustomItem?: boolean;
  itemPhoto?: string;
  borrowerPhoto?: string;
  returnPhoto?: string;
  borrowerName: string;
  borrowerId: string;
  borrowerPhone: string;
  quantity: number;
  borrowDate: string; // YYYY-MM-DD
  returnDate: string; // กำหนดคืน YYYY-MM-DD
  status: RecordStatus;
  createdAt: string;
  rejectReason?: string;
  returnRequestedAt?: string;
  returnedAt?: string;
}

export interface BorrowForm {
  itemId: string;
  itemName?: string;
  isCustomItem?: boolean;
  itemPhoto?: string;
  borrowerPhoto?: string;
  borrowerName: string;
  borrowerId: string;
  borrowerPhone: string;
  quantity: number;
  returnDate: string;
}

export type Tab = 'catalog' | 'requests' | 'inventory';

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}
