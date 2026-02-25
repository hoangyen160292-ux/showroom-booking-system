const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// 中间件
app.use(cors({
  origin: 'http://localhost:8081',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type']
}));
app.use(bodyParser.json());

// 数据文件路径
const DATA_FILE = path.join(__dirname, 'data.json');
const CONFIG_FILE = path.join(__dirname, 'config.json');

// 读取配置文件
function readConfig() {
  if (!fs.existsSync(CONFIG_FILE)) {
    const defaultConfig = {
      departments: [
        "管理委员会",
        "办公室",
        "人力资源部",
        "财务管理部",
        "运营管理中心",
        "品牌市场部",
        "党工会办公室",
        "保密办公室",
        "生态合作部",
        "战略发展部",
        "数字发改事业部",
        "数据服务事业部",
        "公共安全事业部",
        "数字交通事业部",
        "系统服务事业部",
        "数字民生业务部",
        "数字企业事业部",
        "智慧建筑业务部",
        "技术中心(研究院)"
      ],
      guides: [
        { "id": "A", "name": "A", "department": "办公室" },
        { "id": "B", "name": "B", "department": "办公室" },
        { "id": "C", "name": "C", "department": "品牌市场部" },
        { "id": "D", "name": "D", "department": "行政部" },
        { "id": "E", "name": "E", "department": "总经办" }
      ]
    };
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(defaultConfig, null, 2));
    return defaultConfig;
  }
  const config = fs.readFileSync(CONFIG_FILE, 'utf8');
  return JSON.parse(config);
}

// 写入配置文件
function writeConfig(config) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

// 初始化数据文件
function initDataFile() {
  if (!fs.existsSync(DATA_FILE)) {
    const initialData = {
      bookings: [],
      lastGuideIndex: 0
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
  }
}

// 读取数据
function readData() {
  initDataFile();
  const data = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(data);
}

// 写入数据
function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// 检查预约冲突
function checkConflict(bookings, date, timeSlot) {
  return bookings.some(booking => 
    booking.date === date && booking.timeSlot === timeSlot
  );
}

// 分配讲解员
function assignGuide(bookings, requestDepartment) {
  const config = readConfig();
  const GUIDES = config.guides;
  
  // 检查是否有同部门的空闲讲解员
  const availableGuides = GUIDES.filter(guide => {
    // 检查该讲解员在当前预约中是否已被分配
    const isGuideBusy = bookings.some(booking => 
      booking.guide && booking.guide.id === guide.id
    );
    return !isGuideBusy;
  });

  // 优先分配同部门讲解员
  const sameDepartmentGuide = availableGuides.find(
    guide => guide.department === requestDepartment
  );
  if (sameDepartmentGuide) {
    return sameDepartmentGuide;
  }

  // 按顺序分配
  const data = readData();
  let assignedGuide = null;
  
  for (let i = 0; i < GUIDES.length; i++) {
    const guideIndex = (data.lastGuideIndex + i) % GUIDES.length;
    const guide = GUIDES[guideIndex];
    const isGuideBusy = bookings.some(booking => 
      booking.guide && booking.guide.id === guide.id
    );
    if (!isGuideBusy) {
      assignedGuide = guide;
      data.lastGuideIndex = (guideIndex + 1) % GUIDES.length;
      writeData(data);
      break;
    }
  }

  return assignedGuide;
}

// API端点

// 获取所有预约
app.get('/api/bookings', (req, res) => {
  const data = readData();
  res.json(data.bookings);
});

// 创建预约
app.post('/api/bookings', (req, res) => {
  const bookingData = req.body;
  const data = readData();
  
  // 检查冲突
  if (checkConflict(data.bookings, bookingData.date, bookingData.timeSlot)) {
    return res.status(400).json({ error: '该时间段已被预约' });
  }
  
  // 分配讲解员
  const guide = assignGuide(data.bookings, bookingData.department);
  if (!guide) {
    return res.status(400).json({ error: '暂无可用讲解员' });
  }
  
  // 创建预约记录
  const newBooking = {
    id: Date.now().toString(),
    ...bookingData,
    guide,
    status: '已确认',
    createdAt: new Date().toISOString()
  };
  
  data.bookings.push(newBooking);
  writeData(data);
  
  res.json(newBooking);
});

// 删除预约
app.delete('/api/bookings/:id', (req, res) => {
  const { id } = req.params;
  const data = readData();
  
  const bookingIndex = data.bookings.findIndex(b => b.id === id);
  if (bookingIndex === -1) {
    return res.status(404).json({ error: '预约不存在' });
  }
  
  data.bookings.splice(bookingIndex, 1);
  writeData(data);
  
  res.json({ success: true });
});

// 更新讲解员
app.put('/api/bookings/:id/guide', (req, res) => {
  const { id } = req.params;
  const { guideId } = req.body;
  const data = readData();
  const config = readConfig();
  
  const bookingIndex = data.bookings.findIndex(b => b.id === id);
  if (bookingIndex === -1) {
    return res.status(404).json({ error: '预约不存在' });
  }
  
  const guide = config.guides.find(g => g.id === guideId);
  if (!guide) {
    return res.status(400).json({ error: '讲解员不存在' });
  }
  
  data.bookings[bookingIndex].guide = guide;
  writeData(data);
  
  res.json(data.bookings[bookingIndex]);
});

// 导出数据
app.get('/api/export', (req, res) => {
  const data = readData();
  const csvContent = convertToCSV(data.bookings);
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=bookings.csv');
  res.send(csvContent);
});

// 配置管理API

// 获取配置信息
app.get('/api/config', (req, res) => {
  const config = readConfig();
  res.json(config);
});

// 更新配置信息
app.put('/api/config', (req, res) => {
  const newConfig = req.body;
  writeConfig(newConfig);
  res.json({ success: true, message: '配置更新成功' });
});

// 添加部门
app.post('/api/config/departments', (req, res) => {
  const { department } = req.body;
  const config = readConfig();
  
  if (!config.departments.includes(department)) {
    config.departments.push(department);
    writeConfig(config);
    res.json({ success: true, message: '部门添加成功' });
  } else {
    res.status(400).json({ error: '部门已存在' });
  }
});

// 删除部门
app.delete('/api/config/departments/:department', (req, res) => {
  const { department } = req.params;
  const config = readConfig();
  
  const index = config.departments.indexOf(department);
  if (index !== -1) {
    config.departments.splice(index, 1);
    writeConfig(config);
    res.json({ success: true, message: '部门删除成功' });
  } else {
    res.status(404).json({ error: '部门不存在' });
  }
});

// 添加讲解员
app.post('/api/config/guides', (req, res) => {
  const guide = req.body;
  const config = readConfig();
  
  // 生成唯一ID
  const newId = String.fromCharCode(65 + config.guides.length); // A, B, C...
  guide.id = newId;
  
  config.guides.push(guide);
  writeConfig(config);
  res.json({ success: true, message: '讲解员添加成功', guide });
});

// 更新讲解员
app.put('/api/config/guides/:id', (req, res) => {
  const { id } = req.params;
  const updatedGuide = req.body;
  const config = readConfig();
  
  const guideIndex = config.guides.findIndex(g => g.id === id);
  if (guideIndex !== -1) {
    config.guides[guideIndex] = { ...config.guides[guideIndex], ...updatedGuide };
    writeConfig(config);
    res.json({ success: true, message: '讲解员更新成功' });
  } else {
    res.status(404).json({ error: '讲解员不存在' });
  }
});

// 删除讲解员
app.delete('/api/config/guides/:id', (req, res) => {
  const { id } = req.params;
  const config = readConfig();
  
  const guideIndex = config.guides.findIndex(g => g.id === id);
  if (guideIndex !== -1) {
    config.guides.splice(guideIndex, 1);
    writeConfig(config);
    res.json({ success: true, message: '讲解员删除成功' });
  } else {
    res.status(404).json({ error: '讲解员不存在' });
  }
});

// 转换为CSV
function convertToCSV(bookings) {
  const headers = ['ID', '申请人', '申请部门', '费用归属部门', '日期', '时间段', '人数', '陪同人', '讲解员', '讲解员部门', '状态', '创建时间'];
  const rows = bookings.map(booking => [
    booking.id,
    booking.applicant,
    booking.department,
    booking.costDepartment,
    booking.date,
    booking.timeSlot,
    booking.peopleCount,
    booking.accompanyingPersons,
    booking.guide ? booking.guide.name : '',
    booking.guide ? booking.guide.department : '',
    booking.status,
    booking.createdAt
  ]);
  
  const csv = [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n');
  
  return csv;
}

// 启动服务器
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});