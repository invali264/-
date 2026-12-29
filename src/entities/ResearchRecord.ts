import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

/**
 * 研究记录（核心业务实体 2，AC-4.1）。
 * - 归属：userId 为学生本人；只能改 question/hypothesis/basis/validationPlan 四字段（AC-4.2）。
 * - 去重：dedupKey 唯一约束，规范化 = 同学生 + 同项目集（无序）+ 同 question + 同 hypothesis（AC-4.3）。
 * - 不可删：无 deleted_at、无软删除。
 * - collisionRuleId / collisionSnapshot 是记录内的值（不是实体），创建后不可改写。
 */
@Entity('research_records')
export class ResearchRecord {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('integer')
  userId!: number;

  /** 引用的 1–2 个已发布 Project id（JSON 数组，无序去重） */
  @Column('simple-json')
  relatedProjectIds!: number[];

  @Column('varchar', { length: 500 })
  question!: string;

  @Column('varchar', { length: 500 })
  hypothesis!: string;

  @Column('varchar', { length: 2000, nullable: true })
  basis!: string | null;

  @Column('varchar', { length: 2000, nullable: true })
  validationPlan!: string | null;

  /** 碰撞规则 id（可空；带它时创建时服务端生成快照） */
  @Column('varchar', { length: 20, nullable: true })
  collisionRuleId!: string | null;

  /** 碰撞快照（JSON 值对象，可空，创建后只读） */
  @Column('simple-json', { nullable: true })
  collisionSnapshot!: unknown | null;

  /** 去重键：`userId + 排序后的 relatedProjectIds + question + hypothesis` 的摘要 */
  @Column('varchar', { length: 64, unique: true })
  dedupKey!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
