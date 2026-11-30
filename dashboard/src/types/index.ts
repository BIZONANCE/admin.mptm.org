export interface FamilyMember {
  id: string;
  registrationId: string;
  srNo: number;
  name: string;
  relation: string;
  dob: string;
  occupation: string;
  mobile: string;
}

export interface MainMember {
  id: string;
  registrationId: string;
  srNo: number;
  memberNo: string;
  fullName: string;
  mobileNo: string;
  prabhagNo: string;
}

export interface MemberRegistration {
  id: string;
  receiptNo: string;
  date: string;
  registrationFee: number;
  amountInWords: string;
  address: string;
  gaav?: string | null;
  taluka?: string | null;
  city?: string | null;
  district?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  paymentMethod: string;
  paymentScreenshot?: string | null;
  referredBy?: string | null;
  publicToken?: string | null;
  pendingPaymentId?: string | null;
  paymentReference?: string | null;
  status?: string | null;
  paymentMode?: string | null;
  amountPaise?: number | null;
  collectedBy?: string | null;
  createdAt: string;
  updatedAt: string;
  mainMembers: MainMember[];
  familyMembers: FamilyMember[];
}

export interface ManagedUser {
  id: string;
  email: string;
  name: string;
  phone: string;
  city?: string;
  date: string;
  time?: string;
  status: "VERIFIED" | "PENDING";
  role: string;
  referralToken?: string;
  createdAt: string;
}

export interface CareerApplicationItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  position: string;
  message?: string;
  city?: string | null;
  district?: string | null;
  resumeName?: string;
  resumeData?: string;
  status: "PENDING" | "REVIEWED" | "SHORTLISTED" | "REJECTED";
  createdAt: string;
}

export interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject?: string;
  message: string;
  city?: string | null;
  district?: string | null;
  status: "UNREAD" | "READ";
  createdAt: string;
}

export interface DonationItem {
  id: string;
  receiptNo: string;
  name: string;
  mobileNo: string;
  address?: string | null;
  gaav?: string | null;
  taluka?: string | null;
  city: string;
  district?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  amount: number;
  amountInWords: string;
  paymentScreenshot?: string | null;
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExecutiveMemberItem {
  id: string;
  fullName: string;
  designation: string;
  mobileNo: string;
  address?: string | null;
  gaav?: string | null;
  taluka?: string | null;
  city: string;
  district: string;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  photoUrl?: string | null;
  status: string;
  receiptNo?: string | null;
  memberNo?: string | null;
  seriesNo?: string | null;
  registrationFee?: number | string | null;
  paymentMethod?: string | null;
  paymentScreenshot?: string | null;
  transactionId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SocialLinks {
  phone?: string;
  visitUs?: string;
  whatsapp?: string;
  facebook?: string;
  instagram?: string;
  youtube?: string;
  twitter?: string;
  website?: string;
}

export interface AdItem {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  videoUrl?: string;
  mediaType?: "image" | "video";
  adLink?: string;
  socialLinks?: SocialLinks;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface DeletedMemberItem {
  id: string;
  memberType: "PRIMARY" | "EXECUTIVE";
  originalId?: string | null;
  receiptNo?: string | null;
  memberNo?: string | null;
  fullName: string;
  designation?: string | null;
  mobileNo: string;
  email?: string | null;
  address?: string | null;
  gaav?: string | null;
  taluka?: string | null;
  city?: string | null;
  district?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  photoUrl?: string | null;
  registrationFee?: number | null;
  paymentMethod?: string | null;
  paymentReference?: string | null;
  referredBy?: string | null;
  registrationDate?: string | null;
  familyMembers?: any[] | null;
  mainMembers?: any[] | null;
  fullData?: any | null;
  deletedAt: string;
  deletedBy?: string | null;
  reason?: string | null;
}

export interface MatrimonialProfileItem {
  id: string;
  candidateName: string;
  mobileNo: string;
  dob?: string | null;
  age?: number | null;
  gender: "MALE" | "FEMALE" | string;
  maritalStatus?: "UNMARRIED" | "DIVORCED" | string | null;
  state: string;
  city: string;
  address: string;
  biodataUrl: string;
  biodataName?: string | null;
  photoUrl: string;
  photoName?: string | null;
  status: "PENDING" | "APPROVED" | "MATCHED" | "REJECTED" | string;
  createdAt: string;
  updatedAt?: string;
}

