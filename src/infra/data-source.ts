import { DataSource } from 'typeorm';
import { Project } from '../entities/Project';
import { User } from '../entities/User';
import { ResearchRecord } from '../entities/ResearchRecord';

/** 唯一组装处：每轮新增实体只改 entities 数组。 */
export function createDataSource(database = ':memory:'): DataSource {
  return new DataSource({
    type: 'better-sqlite3',
    database,
    entities: [Project, User, ResearchRecord],
    synchronize: true,
    dropSchema: false,
  });
}
