/** Shape of the backend Patient entity as serialized by Jackson. */
export interface Patient {
  id: number;
  fullName: string;
  /** ISO date, e.g. "1990-05-21" (java.time.LocalDate). */
  dateOfBirth: string;
  gender: string;
  bloodGroup: string | null;
  maritalStatus: string | null;
  occupation: string | null;
  preferredLanguage: string | null;
  aadhaarNumber: string;
  /** E.164 India format: "+91" + 10 digits. */
  mobileNumber: string;
  email: string | null;
  houseNo: string | null;
  street: string | null;
  villageOrCity: string;
  district: string;
  state: string;
  pinCode: string;
  emergencyContactName: string | null;
  emergencyContactRelation: string | null;
  emergencyContactMobile: string | null;
  /** ISO local date-time (java.time.LocalDateTime). */
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  isActive: boolean;
}

/** Fields the client may send on POST /api/patients — server owns id and audit columns. */
export type PatientRegistration = Omit<
  Patient,
  'id' | 'createdAt' | 'updatedAt' | 'createdBy' | 'isActive'
>;
