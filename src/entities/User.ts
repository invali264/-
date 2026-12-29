import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

/** 认证基础设施（不计核心业务实体）。被 AC-2.1（登录）、AC-2.2（越权）、AC-3.1（createdBy）逼出。 */
@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('varchar', { length: 50, unique: true })
  username!: string;

  /** scrypt 哈希，格式 salt:hash */
  @Column('varchar', { length: 200 })
  passwordHash!: string;

  /** admin | student */
  @Column('varchar', { length: 20 })
  role!: string;
}
