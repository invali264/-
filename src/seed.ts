import { DataSource } from 'typeorm';
import { Project } from './entities/Project';
import { User } from './entities/User';
import { hashPassword } from './infra/password';

/** 种子账号：2 管理员（R3 并发演示用）+ 2 学生。密码为测试可见的明文约定值。 */
const SEED_USERS = [
  { username: 'admin1', password: 'pass-admin-1', role: 'admin' },
  { username: 'admin2', password: 'pass-admin-2', role: 'admin' },
  { username: 'student1', password: 'pass-student-1', role: 'student' },
  { username: 'student2', password: 'pass-student-2', role: 'student' },
];

// 模块加载时预计算哈希（scrypt 只跑一次，避免每个测试重复哈希）
const USER_ROWS = SEED_USERS.map((u) => ({
  username: u.username,
  passwordHash: hashPassword(u.password),
  role: u.role,
}));

export async function seedUsers(ds: DataSource): Promise<void> {
  const repo = ds.getRepository(User);
  await repo.save(USER_ROWS.map((u) => repo.create(u)));
}

/**
 * R1 种子数据：4 条 published（覆盖 gaps 三种规则 + 全齐）、1 条 draft、1 条 archived。
 * 插入顺序固定 → 自增 id 固定：published 1–4、draft=5、archived=6。
 * version=1、createdBy=null（预置内容，非某管理员所建）。
 */
export async function seedProjects(ds: DataSource): Promise<void> {
  const repo = ds.getRepository(Project);
  const rows = [
    {
      title: '校园失物招领小程序',
      summary: '基于微信小程序的失物招领与归还系统',
      domain: '教育',
      sources: [{ label: 'GitHub 参考实现', url: 'https://example.com/ref1' }],
      evidenceStatus: 'sourced',
      nextStep: '调研校园高频失物类型',
      status: 'published',
    },
    {
      title: '慢性病用药提醒 App',
      summary: '面向老年人的用药提醒与记录',
      domain: '医疗',
      sources: [],
      evidenceStatus: 'described',
      nextStep: '访谈 3 位目标用户',
      status: 'published',
    },
    {
      title: 'AI 口语陪练',
      summary: '基于语音识别的口语练习工具',
      domain: '工具',
      sources: [{ label: '语音识别论文', url: 'https://example.com/ref2' }],
      evidenceStatus: 'assumption',
      nextStep: '做 10 人小规模试用',
      status: 'published',
    },
    {
      title: '像素风塔防游戏',
      summary: '基于网页 Canvas 的塔防小游戏',
      domain: '游戏',
      sources: [{ label: '塔防游戏设计分析', url: 'https://example.com/ref3' }],
      evidenceStatus: 'sourced',
      nextStep: null,
      status: 'published',
    },
    {
      title: '课程表冲突检测',
      summary: '检测选课时间冲突的本地工具',
      domain: '教育',
      sources: [],
      evidenceStatus: 'described',
      nextStep: null,
      status: 'draft',
    },
    {
      title: '旧版笔记同步',
      summary: '已归档的跨端笔记同步方案',
      domain: '工具',
      sources: [],
      evidenceStatus: 'assumption',
      nextStep: null,
      status: 'archived',
    },
  ];
  await repo.save(rows.map((r) => repo.create({ ...r, version: 1, createdBy: null })));
}
