/* 初次使用的虚构数据。传入本地日期生成可独立修改的 State，已有数据不会合并示例。 */
import {
  adminDefaults,
  snapshot,
  reviewKey,
  add,
  weekday,
  start,
  type Access,
  type Entry,
  type State,
  type Project,
  type Report,
} from '../domain/index.ts'
export function seed(today: string): State {
  const projects: Project[] = [
    {
      name: '多模态大模型研究',
      people: [0, 1, 3, 5],
      description: '研究图像与文本的对齐方法，追踪复现实验和模型评估。',
    },
    {
      name: 'LabTrace 平台开发',
      people: [0, 4, 2],
      description: '为实验室搭建科研记录、周报与个人成长档案。',
    },
    {
      name: '知识图谱构建',
      people: [0, 2, 3],
      description: '从论文中抽取实体与关系，构建可检索的知识图谱。',
    },
  ]
  const entries: Entry[] = [],
    reports: Report[] = []
  function make(
    author: number,
    day: string,
    time: string,
    title: string,
    body: string,
    p: number,
    tags: string[],
    access: Access = 'lab',
    star = false,
  ): Entry {
    return {
      id: [author, day, time].join('/'),
      author,
      day,
      time,
      title,
      body,
      projects: [p],
      tags,
      access,
      star,
    }
  }
  entries.push(
    make(
      0,
      today,
      '15:42',
      'CLIP 模型对比实验与结果分析',
      '## 实验进展\n固定训练集和随机种子，比较两种图像预处理方式。\n\n- 完成基线评估\n- 整理难例，检查文本与图像是否匹配\n\n**下一步** 复核长文本样本。',
      0,
      ['对比实验', 'CLIP'],
    ),
    make(
      0,
      today,
      '10:26',
      '周报编辑器交互设计',
      '尝试把日视图和周视图关联到同一条记录。\n\n需要验证修改后的内容如何影响已经发布的周报。',
      1,
      ['产品设计'],
      'private',
    ),
  )
  const topics = [
    ['消融实验方案梳理', '分组控制视觉编码器、投影层和训练步数。'],
    ['完成个人主页原型', '把个人介绍和成长时间线放在一起，邀请组员试用。'],
    ['文献实体抽取与去重', '核对论文标题和 DOI，整理无法自动合并的条目。'],
    ['精读对比学习论文', '梳理损失函数与负样本采样之间的关系。'],
    ['记录日历的隐私设计', '只统计当前读者可见的记录，避免从色块推断私人活动。'],
    ['图数据库查询实验', '按年份和研究方向检索论文，分析返回的路径。'],
  ]
  for (let i = 1; i < 128; i++) {
    if (i > 1 && ((i * 113) % 31 < 8 || weekday(add(today, -i)) === 6)) continue
    const j = (i * 7 + Math.floor(i / 7)) % topics.length
    entries.push(
      make(
        0,
        add(today, -i),
        '14:30',
        topics[j][0],
        topics[j][1],
        j % 3,
        ['研究笔记'],
        i % 5 === 0 ? 'mentor' : 'lab',
        i === 4 || i === 17 || i === 34,
      ),
    )
  }
  for (let i = 4; i > 0; i--) {
    const r = snapshot(entries, add(today, -7 * i))
    r.published = add(r.monday, 6) + 'T13:40:00'
    reports.push(r)
  }
  const samples = [
    make(
      3,
      add(start(today), -4),
      '11:40',
      '知识图谱中的关系标注规范',
      '已整理新一版标注规范，组会时一起复核分歧较大的样本。',
      2,
      ['组会'],
    ),
    make(
      4,
      add(start(today), -3),
      '14:10',
      '完成首轮交互原型测试',
      '邀请三名同学体验了周报预览，下一轮将重点验证手机端的填写体验。',
      1,
      ['产品设计'],
      'lab',
      true,
    ),
    make(
      2,
      add(start(today), -2),
      '13:40',
      '论文实体链接与消歧',
      '整理了同名实体的识别规则，补充了缩写的映射表。',
      2,
      ['实体链接'],
    ),
    make(
      1,
      add(start(today), -1),
      '16:20',
      '视觉语言模型的指令微调',
      '复现 CLIP 微调时，小批量训练导致验证集召回率波动。固定随机种子并用梯度累积扩大有效批次后，波动减小，仍需复测。',
      0,
      ['微调'],
    ),
  ]
  for (const e of samples)
    reports.push({
      author: e.author,
      monday: start(e.day),
      entries: [e],
      published: e.day + 'T' + e.time + ':00',
    })
  const reviews: State['reviews'] = {}
  const examples = [
    {
      author: 1,
      project: 0,
      title: '图文检索中的长文本偏差',
      body: '把测试集按描述长度分成三组后，长文本组的召回率下降最明显。检查了 30 组失败样本，其中 18 组在分词时丢失了关键属性。',
      question: '想请教一下，下一轮应该优先做分段编码，还是先用更长的上下文重新训练？',
      plan: '固定视觉编码器，比较截断、分段平均和最大池化三种策略。',
    },
    {
      author: 2,
      project: 2,
      title: '补充论文实体的同名消歧规则',
      body: '比对了作者、单位与合作者三类字段。对姓名缩写完全一致的样本，加入合作者关系可以减少错误合并。',
      question: '',
      plan: '抽样复核跨校同名作者的匹配结果，整理标注分歧。',
    },
    {
      author: 4,
      project: 1,
      title: '完成移动端周报预览测试',
      body: '邀请四位同学分别用手机和电脑检查同一份周报。两位同学在预览时没有注意到导师与成员视角的区别。',
      question: '',
      plan: '调整预览标题和可见范围提示，再做一轮可用性测试。',
    },
  ]
  for (const item of examples) {
    const day = add(start(today), Math.min(Math.max(0, weekday(today) - 1), item.author === 1 ? 2 : 1))
    const time = item.author === 1 ? '15:40' : item.author === 2 ? '11:30' : '10:10'
    const record = make(item.author, day, time, item.title, item.body, item.project, ['研究进展'])
    const report: Report = {
      author: item.author,
      monday: start(today),
      published: day + 'T' + time + ':00',
      entries: [record],
      plan: item.plan,
      recipient: 3,
    }
    if (item.question)
      report.entries.push(
        make(item.author, day, '15:35', '想和老师讨论', item.question, item.project, [], 'mentor'),
      )
    reports.push(report)
    if (item.author === 4)
      reviews[reviewKey(3, report)] = {
        teacher: 3,
        text: '可以在下一轮测试中先让同学说出预期的读者，再核对预览结果。',
        at: day + 'T12:00:00',
      }
  }
  return {
    reviews,
    reviewDrafts: {},
    admin: adminDefaults(),
    projects,
    entries,
    reports,
    summaries: {},
    plans: {},
    mode: '单色',
    readme:
      '## 你好，我是 Andrew 👋\n研究图像与语言如何建立联系，也喜欢为实验室做一些好用的小工具。\n\n**研究方向**　多模态学习、计算机视觉',
  }
}
