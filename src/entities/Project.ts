import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

/**
 * 先例项目档案（核心业务实体 1）。
 * 本轮 R1 只建列表/详情所需的字段（被 AC-1.1、AC-1.2 逼出），
 * 其余字段（problem/solution/scenario/opportunity/version/createdBy/…）随 R2–R4 增量加。
 */
@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('varchar', { length: 200 })
  title!: string;

  @Column('varchar', { length: 2000 })
  summary!: string;

  @Column('varchar', { length: 50 })
  domain!: string;

  /** 值对象数组 [{ label, url }]，不建 Source 表 */
  @Column('simple-json')
  sources!: { label: string; url: string }[];

  /** sourced | described | assumption 三档之一 */
  @Column('varchar', { length: 20 })
  evidenceStatus!: string;

  @Column('varchar', { length: 1000, nullable: true })
  nextStep!: string | null;

  /** draft | published | archived */
  @Column('varchar', { length: 20 })
  status!: string;

  /** 乐观锁版本号，建档时 = 1（AC-3.1） */
  @Column('integer')
  version!: number;

  /** 建档管理员 id（AC-3.1）；R1 种子项目为 null */
  @Column('integer', { nullable: true })
  createdBy!: number | null;

  // —— R4：碰撞引擎必需四字段（可为空，缺了依赖它的规则不触发）——

  @Column('varchar', { length: 2000, nullable: true })
  problem!: string | null;

  @Column('varchar', { length: 2000, nullable: true })
  solution!: string | null;

  @Column('varchar', { length: 2000, nullable: true })
  scenario!: string | null;

  @Column('varchar', { length: 2000, nullable: true })
  opportunity!: string | null;
}
