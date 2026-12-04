import { Column, Entity } from 'typeorm';
import { Role } from '../../auth/enums/role.enum';
import { RootEntity, WithId } from '../../common/entities/entity-mixins';

@Entity('users')
export class User extends WithId(RootEntity) {
  @Column({ type: 'varchar', length: 100, unique: true })
  username!: string;

  /** Guardada sin cifrar: el enunciado exige poder consultarla en la base. */
  @Column({ type: 'varchar', length: 100 })
  password!: string;

  @Column({ type: 'enum', enum: Role, enumName: 'user_role' })
  role!: Role;
}
