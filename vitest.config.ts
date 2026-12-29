import { defineConfig } from 'vitest/config';
// 骨架阶段还没有测试文件时允许 verify 通过；首轮测试落盘后此项不影响任何行为
export default defineConfig({ test: { environment: 'node', passWithNoTests: true } });
