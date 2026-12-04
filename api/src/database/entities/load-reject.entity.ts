import { Column, Entity } from 'typeorm';
import { RootEntity, WithId } from '../../common/entities/entity-mixins';

/** Fila del CSV que no pasó las validaciones y quedó fuera de `products`. */
@Entity('load_rejects')
export class LoadReject extends WithId(RootEntity) {
  /** Línea del archivo (el encabezado es la línea 1). Única para que la carga sea idempotente. */
  @Column({ name: 'row_number', type: 'int', unique: true })
  rowNumber!: number;

  @Column({ name: 'raw_line', type: 'text' })
  rawLine!: string;

  @Column({ type: 'varchar', length: 255 })
  reason!: string;
}
