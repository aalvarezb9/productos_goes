/** Auditoría de origen: quién y cuándo dio de alta y modificó el registro. */
export interface Auditable {
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}
