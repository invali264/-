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
 * R4 种子数据：12 条（9 published / 2 draft / 1 archived）。
 * 插入顺序固定 → 自增 id 固定：published 1–4、draft 5、archived 6、published 7–12（其中 11 为 draft）。
 * 注意：R1–R3 的测试依赖 id 1–6 的语义（1 教育 sourced、2 医疗 described、3 工具 assumption、4 游戏 sourced、5 draft、6 archived），保留不动。
 * R4 补 problem/solution/scenario/opportunity，供碰撞引擎 4 条规则判定（缺字段的规则不触发）。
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
      problem: '失物招领信息分散在群聊和公告栏',
      solution: '微信小程序统一发布与认领',
      scenario: '校园日常',
      opportunity: '线下失主与拾得者难匹配',
    },
    {
      title: '慢性病用药提醒 App',
      summary: '面向老年人的用药提醒与记录',
      domain: '医疗',
      sources: [],
      evidenceStatus: 'described',
      nextStep: '访谈 3 位目标用户',
      status: 'published',
      problem: '老人忘服药',
      solution: '定时提醒加服药记录',
      scenario: '居家养老',
      opportunity: '提醒被忽略、依从性差',
    },
    {
      title: 'AI 口语陪练',
      summary: '基于语音识别的口语练习工具',
      domain: '工具',
      sources: [{ label: '语音识别论文', url: 'https://example.com/ref2' }],
      evidenceStatus: 'assumption',
      nextStep: '做 10 人小规模试用',
      status: 'published',
      problem: '口语练习缺即时反馈',
      solution: '语音识别即时纠错',
      scenario: '自学场景',
      opportunity: '识别准确率有限',
    },
    {
      title: '像素风塔防游戏',
      summary: '基于网页 Canvas 的塔防小游戏',
      domain: '游戏',
      sources: [{ label: '塔防游戏设计分析', url: 'https://example.com/ref3' }],
      evidenceStatus: 'sourced',
      nextStep: null,
      status: 'published',
      problem: '塔防关卡设计',
      solution: 'Canvas 像素渲染与波次系统',
      scenario: '休闲游戏',
      opportunity: '内容量不足',
    },
    {
      title: '课程表冲突检测',
      summary: '检测选课时间冲突的本地工具',
      domain: '教育',
      sources: [],
      evidenceStatus: 'described',
      nextStep: null,
      status: 'draft',
      problem: '选课时间冲突',
      solution: null,
      scenario: null,
      opportunity: null,
    },
    {
      title: '旧版笔记同步',
      summary: '已归档的跨端笔记同步方案',
      domain: '工具',
      sources: [],
      evidenceStatus: 'assumption',
      nextStep: null,
      status: 'archived',
      problem: null,
      solution: null,
      scenario: null,
      opportunity: null,
    },
    {
      title: '校园二手交易平台',
      summary: '校园二手物品发布与交易撮合',
      domain: '教育',
      sources: [{ label: '交易平台调研', url: 'https://example.com/ref7' }],
      evidenceStatus: 'sourced',
      nextStep: '调研纠纷处理机制',
      status: 'published',
      problem: '二手物品流转低效',
      solution: '统一信息流撮合买卖双方',
      scenario: '校园',
      opportunity: '信任与纠纷难处理',
    },
    {
      title: '养老院健康监测',
      summary: '养老院老人健康数据看板',
      domain: '医疗',
      sources: [{ label: '健康监测案例', url: 'https://example.com/ref8' }],
      evidenceStatus: 'sourced',
      nextStep: null,
      status: 'published',
      problem: '老人健康数据零散',
      solution: '传感器采集加看板汇总',
      scenario: '机构养老',
      opportunity: '误报率高',
    },
    {
      title: '学习笔记知识库',
      summary: '个人学习笔记的结构化检索',
      domain: '教育',
      sources: [],
      evidenceStatus: 'described',
      nextStep: '试做标签体系',
      status: 'published',
      problem: '笔记散乱难检索',
      solution: '结构化加标签检索',
      scenario: '个人学习',
      opportunity: '维护成本高',
    },
    {
      title: '日程待办聚合',
      summary: '聚合多平台日程与待办',
      domain: '工具',
      sources: [{ label: '聚合应用分析', url: 'https://example.com/ref10' }],
      evidenceStatus: 'assumption',
      nextStep: null,
      status: 'published',
      problem: '多平台日程割裂',
      solution: '聚合加统一提醒',
      scenario: '办公',
      opportunity: '接口依赖不稳定',
    },
    {
      title: '课程项目展示站',
      summary: '课程项目作品集展示',
      domain: '教育',
      sources: [],
      evidenceStatus: 'described',
      nextStep: null,
      status: 'draft',
      problem: null,
      solution: null,
      scenario: null,
      opportunity: null,
    },
    {
      title: '校园跑腿配送',
      summary: '校内众包跑腿配送',
      domain: '教育',
      sources: [{ label: '跑腿平台分析', url: 'https://example.com/ref12' }],
      evidenceStatus: 'sourced',
      nextStep: null,
      status: 'published',
      problem: '校内配送时效差',
      solution: '学生众包接单',
      scenario: '校园',
      opportunity: '高峰期运力不足',
    },
  ];
  await repo.save(rows.map((r) => repo.create({ ...r, version: 1, createdBy: null })));
}
