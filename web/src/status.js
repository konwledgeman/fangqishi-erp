// 案件状态 -> Element 标签颜色
const MAP = {
  待起诉: 'info',
  资料制作中: 'info',
  立案中: 'warning',
  受理中: 'warning',
  开庭审理中: 'primary',
  已判决: 'primary',
  上诉中: 'danger',
  再审中: 'danger',
  强制执行中: 'danger',
  调解中: 'success',
  已结案: 'success',
  暂停: 'info',
  其他: 'info',
  待补充: 'info',
};

export function statusType(status) {
  return MAP[status] || 'info';
}
