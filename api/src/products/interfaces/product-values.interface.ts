/** Valores que se guardan al crear o reemplazar un producto. */
export interface ProductValues {
  upcCode: string;
  upcDescription: string | null;
  subcategoryId: number;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}
