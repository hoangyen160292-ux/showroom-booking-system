<template>
  <div class="app-container">
    <h1>企业展厅预约系统</h1>
    
    <el-tabs v-model="activeTab">
      <el-tab-pane label="预约表单" name="booking">
        <el-form :model="bookingForm" :rules="rules" ref="bookingFormRef" label-width="120px" class="booking-form">
          <el-form-item label="申请人" prop="applicant">
            <el-input v-model="bookingForm.applicant" placeholder="请输入申请人姓名"></el-input>
          </el-form-item>
          
          <el-form-item label="申请部门" prop="department">
            <el-select v-model="bookingForm.department" placeholder="请选择申请部门" :loading="loadingDepartments">
              <el-option 
                v-for="dept in departments" 
                :key="dept" 
                :label="dept" 
                :value="dept"
              ></el-option>
            </el-select>
          </el-form-item>
          
          <el-form-item label="费用归属部门" prop="costDepartment">
            <el-select v-model="bookingForm.costDepartment" placeholder="请选择费用归属部门" :loading="loadingDepartments">
              <el-option 
                v-for="dept in departments" 
                :key="dept" 
                :label="dept" 
                :value="dept"
              ></el-option>
            </el-select>
          </el-form-item>
          
          <el-form-item label="日期" prop="date">
            <el-date-picker
              v-model="bookingForm.date"
              type="date"
              placeholder="选择日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              :disabled-date="disabledDate"
            ></el-date-picker>
          </el-form-item>
          
          <el-form-item label="时间段" prop="timeSlot">
            <el-select v-model="bookingForm.timeSlot" placeholder="请选择时间段">
              <el-option label="9:00-10:00" value="9:00-10:00"></el-option>
              <el-option label="10:00-11:00" value="10:00-11:00"></el-option>
              <el-option label="11:00-12:00" value="11:00-12:00"></el-option>
              <el-option label="14:00-15:00" value="14:00-15:00"></el-option>
              <el-option label="15:00-16:00" value="15:00-16:00"></el-option>
              <el-option label="16:00-17:00" value="16:00-17:00"></el-option>
            </el-select>
          </el-form-item>
          
          <el-form-item label="人数" prop="peopleCount">
            <el-input-number v-model="bookingForm.peopleCount" :min="1" :max="50" placeholder="请输入人数"></el-input-number>
          </el-form-item>
          
          <el-form-item label="陪同人" prop="accompanyingPersons">
            <el-input v-model="bookingForm.accompanyingPersons" placeholder="请输入陪同人姓名，多个用逗号分隔"></el-input>
          </el-form-item>
          
          <el-form-item>
            <el-button type="primary" @click="submitBooking" :loading="submitting">提交预约</el-button>
            <el-button @click="resetForm">重置</el-button>
          </el-form-item>
        </el-form>
      </el-tab-pane>
      
      <el-tab-pane label="管理员界面" name="admin">
        <div class="admin-actions">
          <el-button type="primary" @click="exportData">导出数据</el-button>
        </div>
        
        <el-table :data="bookings" style="width: 100%">
          <el-table-column prop="id" label="ID" width="180"></el-table-column>
          <el-table-column prop="applicant" label="申请人"></el-table-column>
          <el-table-column prop="department" label="申请部门"></el-table-column>
          <el-table-column prop="costDepartment" label="费用归属部门"></el-table-column>
          <el-table-column prop="date" label="日期"></el-table-column>
          <el-table-column prop="timeSlot" label="时间段"></el-table-column>
          <el-table-column prop="peopleCount" label="人数"></el-table-column>
          <el-table-column prop="accompanyingPersons" label="陪同人"></el-table-column>
          <el-table-column label="讲解员">
            <template #default="scope">
              <el-select 
                v-model="editingGuides[scope.row.id]" 
                placeholder="选择讲解员" 
                @change="updateGuide(scope.row.id, editingGuides[scope.row.id])"
                style="width: 120px"
              >
                <el-option 
                  v-for="guide in guides" 
                  :key="guide.id" 
                  :label="guide.name" 
                  :value="guide.id"
                ></el-option>
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="讲解员部门">
            <template #default="scope">
              {{ getGuideDepartment(scope.row.guideId) }}
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态"></el-table-column>
          <el-table-column label="操作">
            <template #default="scope">
              <el-button type="danger" size="small" @click="deleteBooking(scope.row.id)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
      
      <el-tab-pane label="配置管理" name="config">
        <div class="config-container">
          <!-- 部门管理 -->
          <div class="config-section">
            <h3>部门管理</h3>
            <div class="config-actions">
              <el-input v-model="newDepartment" placeholder="输入新部门名称" style="width: 300px; margin-right: 10px;"></el-input>
              <el-button type="primary" @click="addDepartment">添加部门</el-button>
            </div>
            <el-table :data="departments.map(dept => ({ name: dept }))" style="width: 100%; margin-top: 20px;">
              <el-table-column prop="name" label="部门名称"></el-table-column>
              <el-table-column label="操作">
                <template #default="scope">
                  <el-button type="danger" size="small" @click="deleteDepartment(scope.row.name)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
          
          <!-- 讲解员管理 -->
          <div class="config-section" style="margin-top: 40px;">
            <h3>讲解员管理</h3>
            <div class="config-actions">
              <el-input v-model="newGuide.name" placeholder="输入讲解员姓名" style="width: 200px; margin-right: 10px;"></el-input>
              <el-select v-model="newGuide.department" placeholder="选择所属部门" style="width: 200px; margin-right: 10px;">
                <el-option 
                  v-for="dept in departments" 
                  :key="dept" 
                  :label="dept" 
                  :value="dept"
                ></el-option>
              </el-select>
              <el-button type="primary" @click="addGuide">添加讲解员</el-button>
            </div>
            <el-table :data="guides" style="width: 100%; margin-top: 20px;">
              <el-table-column prop="id" label="ID"></el-table-column>
              <el-table-column prop="name" label="姓名"></el-table-column>
              <el-table-column label="所属部门">
                <template #default="scope">
                  <el-select v-model="scope.row.department" @change="updateGuideConfig(scope.row)">
                    <el-option 
                      v-for="dept in departments" 
                      :key="dept" 
                      :label="dept" 
                      :value="dept"
                    ></el-option>
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column label="操作">
                <template #default="scope">
                  <el-button type="danger" size="small" @click="deleteGuide(scope.row.id)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
import { createClient } from '@supabase/supabase-js'

export default {
  name: 'App',
  data() {
    return {
      // Supabase配置
      supabase: null,
      activeTab: 'booking',
      bookingForm: {
        applicant: '',
        department: '',
        costDepartment: '',
        date: '',
        timeSlot: '',
        peopleCount: 1,
        accompanyingPersons: ''
      },
      rules: {
        applicant: [{ required: true, message: '请输入申请人姓名', trigger: 'blur' }],
        department: [{ required: true, message: '请选择申请部门', trigger: 'change' }],
        costDepartment: [{ required: true, message: '请选择费用归属部门', trigger: 'change' }],
        date: [{ required: true, message: '请选择日期', trigger: 'change' }],
        timeSlot: [{ required: true, message: '请选择时间段', trigger: 'change' }],
        peopleCount: [{ required: true, message: '请输入人数', trigger: 'blur' }]
      },
      submitting: false,
      bookings: [],
      bookingFormRef: null,
      guides: [],
      departments: [],
      loadingDepartments: false,
      editingGuides: {},
      // 配置管理相关
      newDepartment: '',
      newGuide: {
        name: '',
        department: ''
      }
    }
  },
  mounted() {
    // 初始化Supabase客户端
    this.initSupabase()
    // 初始化数据库表结构
    this.initDatabase()
    // 加载配置和数据
    this.loadConfig()
    this.loadBookings()
  },
  watch: {
    // 监听bookings变化，更新editingGuides
    bookings: {
      handler(newBookings) {
        newBookings.forEach(booking => {
          if (booking.guideId) {
            this.editingGuides[booking.id] = booking.guideId
          }
        })
      },
      deep: true,
      immediate: true
    }
  },
  methods: {
    // 初始化Supabase客户端
    initSupabase() {
      const supabaseUrl = 'https://gzabmmgfonmbbwuhwain.supabase.co'
      const supabaseKey = 'sb_publishable_o9hSHf6B4DwM4-2teUYKvA_utFXyLw1'
      this.supabase = createClient(supabaseUrl, supabaseKey)
    },
    
    // 初始化数据库表结构
    async initDatabase() {
      try {
        // 创建配置表
        const { error: configError } = await this.supabase
          .from('config')
          .select('id')
          .limit(1)
        
        if (configError && configError.code === '42P01') {
          // 表不存在，初始化配置数据
          await this.supabase
            .from('config')
            .insert({
              id: '1',
              departments: [
                '管理委员会',
                '办公室',
                '人力资源部',
                '财务管理部',
                '运营管理中心',
                '品牌市场部',
                '党工会办公室',
                '保密办公室',
                '生态合作部',
                '战略发展部',
                '数字发改事业部',
                '数据服务事业部',
                '公共安全事业部',
                '数字交通事业部',
                '系统服务事业部',
                '数字民生业务部',
                '数字企业事业部',
                '智慧建筑业务部',
                '技术中心(研究院)'
              ],
              guides: [
                { id: 'A', name: 'A', department: '办公室' },
                { id: 'B', name: 'B', department: '办公室' },
                { id: 'C', name: 'C', department: '品牌市场部' },
                { id: 'D', name: 'D', department: '行政部' },
                { id: 'E', name: 'E', department: '总经办' }
              ]
            })
        }
        
        // 创建预约表
        const { error: bookingError } = await this.supabase
          .from('bookings')
          .select('id')
          .limit(1)
        
        // 表结构会由Supabase自动创建
      } catch (error) {
        console.error('初始化数据库失败:', error)
        this.$message.error('初始化数据库失败')
      }
    },
    
    // 加载配置信息
    async loadConfig() {
      try {
        this.loadingDepartments = true
        const { data, error } = await this.supabase
          .from('config')
          .select('departments, guides')
          .eq('id', '1')
          .single()
        
        if (error) {
          console.error('加载配置失败:', error)
          // 使用默认配置
          this.departments = [
            '管理委员会',
            '办公室',
            '人力资源部',
            '财务管理部',
            '运营管理中心',
            '品牌市场部',
            '党工会办公室',
            '保密办公室',
            '生态合作部',
            '战略发展部',
            '数字发改事业部',
            '数据服务事业部',
            '公共安全事业部',
            '数字交通事业部',
            '系统服务事业部',
            '数字民生业务部',
            '数字企业事业部',
            '智慧建筑业务部',
            '技术中心(研究院)'
          ]
          this.guides = [
            { id: 'A', name: 'A', department: '办公室' },
            { id: 'B', name: 'B', department: '办公室' },
            { id: 'C', name: 'C', department: '品牌市场部' },
            { id: 'D', name: 'D', department: '行政部' },
            { id: 'E', name: 'E', department: '总经办' }
          ]
        } else {
          this.departments = data.departments
          this.guides = data.guides
        }
      } catch (error) {
        console.error('加载配置失败:', error)
        this.$message.error('加载配置失败')
        // 使用默认配置
        this.departments = [
          '管理委员会',
          '办公室',
          '人力资源部',
          '财务管理部',
          '运营管理中心',
          '品牌市场部',
          '党工会办公室',
          '保密办公室',
          '生态合作部',
          '战略发展部',
          '数字发改事业部',
          '数据服务事业部',
          '公共安全事业部',
          '数字交通事业部',
          '系统服务事业部',
          '数字民生业务部',
          '数字企业事业部',
          '智慧建筑业务部',
          '技术中心(研究院)'
        ]
        this.guides = [
          { id: 'A', name: 'A', department: '办公室' },
          { id: 'B', name: 'B', department: '办公室' },
          { id: 'C', name: 'C', department: '品牌市场部' },
          { id: 'D', name: 'D', department: '行政部' },
          { id: 'E', name: 'E', department: '总经办' }
        ]
      } finally {
        this.loadingDepartments = false
      }
    },
    
    // 保存配置
    async saveConfig() {
      try {
        await this.supabase
          .from('config')
          .upsert({
            id: '1',
            departments: this.departments,
            guides: this.guides
          })
      } catch (error) {
        console.error('保存配置失败:', error)
        this.$message.error('保存配置失败')
      }
    },
    
    // 禁用过去的日期
    disabledDate(time) {
      return time.getTime() < Date.now() - 8.64e7
    },
    
    // 分配讲解员逻辑
    async assignGuide(requestDepartment) {
      // 同部门优先
      const sameDeptGuides = this.guides.filter(guide => guide.department === requestDepartment)
      if (sameDeptGuides.length > 0) {
        // 随机选择一个同部门讲解员
        return sameDeptGuides[Math.floor(Math.random() * sameDeptGuides.length)]
      }
      
      // 轮询选择讲解员
      if (this.guides.length > 0) {
        // 基于预约数量轮询
        const { data: bookings } = await this.supabase
          .from('bookings')
          .select('guideId')
        
        // 统计每个讲解员的预约次数
        const guideCount = {}
        bookings.forEach(booking => {
          if (booking.guideId) {
            guideCount[booking.guideId] = (guideCount[booking.guideId] || 0) + 1
          }
        })
        
        // 选择预约次数最少的讲解员
        let selectedGuide = this.guides[0]
        let minCount = guideCount[selectedGuide.id] || 0
        
        for (const guide of this.guides) {
          const count = guideCount[guide.id] || 0
          if (count < minCount) {
            minCount = count
            selectedGuide = guide
          }
        }
        
        return selectedGuide
      }
      
      return null
    },
    
    // 检查时间段是否已被预约
    async checkTimeSlotConflict(date, timeSlot) {
      const { data, error } = await this.supabase
        .from('bookings')
        .select('id')
        .eq('date', date)
        .eq('timeSlot', timeSlot)
        .eq('status', '成功')
      
      if (error) {
        console.error('检查时间段冲突失败:', error)
        return false
      }
      
      return data.length > 0
    },
    
    // 提交预约
    async submitBooking() {
      try {
        await this.$refs.bookingFormRef.validate()
        this.submitting = true
        
        // 检查时间段冲突
        const hasConflict = await this.checkTimeSlotConflict(this.bookingForm.date, this.bookingForm.timeSlot)
        if (hasConflict) {
          this.$message.error('预约失败，请联系管理员88186550')
          return
        }
        
        // 分配讲解员
        const guide = await this.assignGuide(this.bookingForm.department)
        if (!guide) {
          this.$message.error('暂无可用讲解员，请联系管理员')
          return
        }
        
        // 创建预约记录
        const { data, error } = await this.supabase
          .from('bookings')
          .insert({
            applicant: this.bookingForm.applicant,
            department: this.bookingForm.department,
            costDepartment: this.bookingForm.costDepartment,
            date: this.bookingForm.date,
            timeSlot: this.bookingForm.timeSlot,
            peopleCount: this.bookingForm.peopleCount,
            accompanyingPersons: this.bookingForm.accompanyingPersons,
            guideId: guide.id,
            status: '成功'
          })
          .select()
          .single()
        
        if (error) {
          console.error('创建预约失败:', error)
          this.$message.error('创建预约失败，请重试')
          return
        }
        
        this.$message.success(`预约成功！分配的讲解员：${guide.name}（${guide.department}）`)
        this.resetForm()
        this.loadBookings()
      } catch (error) {
        this.$message.error(error.message)
      } finally {
        this.submitting = false
      }
    },
    
    // 重置表单
    resetForm() {
      this.$refs.bookingFormRef.resetFields()
    },
    
    // 加载所有预约
    async loadBookings() {
      try {
        const { data, error } = await this.supabase
          .from('bookings')
          .select('*')
          .order('created_at', { ascending: false })
        
        if (error) {
          console.error('加载预约失败:', error)
          this.bookings = []
          return
        }
        
        this.bookings = data
      } catch (error) {
        console.error('加载预约失败:', error)
        this.bookings = []
      }
    },
    
    // 删除预约
    async deleteBooking(id) {
      try {
        await this.$confirm('确定要删除这个预约吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        const { error } = await this.supabase
          .from('bookings')
          .delete()
          .eq('id', id)
        
        if (error) {
          console.error('删除预约失败:', error)
          throw new Error('删除失败')
        }
        
        this.$message.success('删除成功！')
        this.loadBookings()
      } catch (error) {
        if (error !== 'cancel') {
          this.$message.error(error.message)
        }
      }
    },
    
    // 导出数据
    async exportData() {
      try {
        const { data, error } = await this.supabase
          .from('bookings')
          .select('*')
        
        if (error) {
          console.error('导出数据失败:', error)
          this.$message.error('导出数据失败')
          return
        }
        
        // 生成CSV
        const headers = ['ID', '申请人', '申请部门', '费用归属部门', '日期', '时间段', '人数', '陪同人', '讲解员', '讲解员部门', '状态', '创建时间']
        const csvContent = [
          headers.join(','),
          ...data.map(booking => [
            booking.id,
            `"${booking.applicant}"`,
            `"${booking.department}"`,
            `"${booking.costDepartment}"`,
            booking.date,
            booking.timeSlot,
            booking.peopleCount,
            `"${booking.accompanyingPersons || ''}"`,
            `"${this.getGuideName(booking.guideId)}"`,
            `"${this.getGuideDepartment(booking.guideId)}"`,
            booking.status,
            booking.created_at
          ].join(','))
        ].join('\n')
        
        // 下载CSV文件
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.setAttribute('href', url)
        link.setAttribute('download', `预约数据_${new Date().toISOString().slice(0, 10)}.csv`)
        link.style.visibility = 'hidden'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      } catch (error) {
        console.error('导出数据失败:', error)
        this.$message.error('导出数据失败')
      }
    },
    
    // 更新讲解员
    async updateGuide(bookingId, guideId) {
      try {
        const { error } = await this.supabase
          .from('bookings')
          .update({ guideId })
          .eq('id', bookingId)
        
        if (error) {
          console.error('更新讲解员失败:', error)
          throw new Error('更新讲解员失败')
        }
        
        this.$message.success('讲解员更新成功！')
        this.loadBookings()
      } catch (error) {
        this.$message.error(error.message)
        // 恢复原来的讲解员
        const booking = this.bookings.find(b => b.id === bookingId)
        if (booking && booking.guideId) {
          this.editingGuides[bookingId] = booking.guideId
        }
      }
    },
    
    // 获取讲解员名称
    getGuideName(guideId) {
      if (!guideId) return '-'
      const guide = this.guides.find(g => g.id === guideId)
      return guide ? guide.name : '-'
    },
    
    // 获取讲解员部门
    getGuideDepartment(guideId) {
      if (!guideId) return '-'
      const guide = this.guides.find(g => g.id === guideId)
      return guide ? guide.department : '-'
    },
    
    // 部门管理
    async addDepartment() {
      if (!this.newDepartment.trim()) {
        this.$message.error('请输入部门名称')
        return
      }
      
      if (this.departments.includes(this.newDepartment.trim())) {
        this.$message.error('部门已存在')
        return
      }
      
      this.departments.push(this.newDepartment.trim())
      await this.saveConfig()
      this.$message.success('部门添加成功')
      this.newDepartment = ''
    },
    
    async deleteDepartment(department) {
      try {
        await this.$confirm('确定要删除这个部门吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        this.departments = this.departments.filter(dept => dept !== department)
        await this.saveConfig()
        this.$message.success('部门删除成功')
      } catch (error) {
        if (error !== 'cancel') {
          this.$message.error(error.message)
        }
      }
    },
    
    // 讲解员管理
    async addGuide() {
      if (!this.newGuide.name.trim() || !this.newGuide.department) {
        this.$message.error('请填写完整的讲解员信息')
        return
      }
      
      // 生成唯一ID
      const guideId = String.fromCharCode(65 + this.guides.length)
      
      this.guides.push({
        id: guideId,
        name: this.newGuide.name.trim(),
        department: this.newGuide.department
      })
      
      await this.saveConfig()
      this.$message.success('讲解员添加成功')
      this.newGuide = { name: '', department: '' }
    },
    
    async updateGuideConfig(guide) {
      await this.saveConfig()
      this.$message.success('讲解员信息更新成功')
    },
    
    async deleteGuide(guideId) {
      try {
        await this.$confirm('确定要删除这个讲解员吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        this.guides = this.guides.filter(guide => guide.id !== guideId)
        await this.saveConfig()
        this.$message.success('讲解员删除成功')
      } catch (error) {
        if (error !== 'cancel') {
          this.$message.error(error.message)
        }
      }
    }
  }
}
</script>

<style>
.app-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

h1 {
  text-align: center;
  color: #333;
  margin-bottom: 30px;
  font-size: 24px;
  font-weight: bold;
}

.booking-form {
  background: #f9f9f9;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.admin-actions {
  margin-bottom: 20px;
  text-align: right;
}

.el-tabs {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  padding: 20px;
}

/* 配置管理样式 */
.config-container {
  padding: 20px;
}

.config-section {
  background: #f9f9f9;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 8px 0 rgba(0, 0, 0, 0.08);
}

.config-section h3 {
  margin-top: 0;
  margin-bottom: 20px;
  color: #333;
  font-size: 18px;
  font-weight: bold;
}

.config-actions {
  margin-bottom: 20px;
}

/* 表单样式优化 */
.el-form-item {
  margin-bottom: 20px;
}

.el-form-item__label {
  font-weight: 500;
}

.el-button--primary {
  margin-right: 10px;
}

/* 表格样式优化 */
.el-table {
  box-shadow: 0 2px 8px 0 rgba(0, 0, 0, 0.08);
}

.el-table th {
  background-color: #f5f7fa;
  font-weight: bold;
}

/* 响应式设计 */
@media screen and (max-width: 768px) {
  .app-container {
    padding: 10px;
  }
  
  .booking-form {
    padding: 20px;
  }
  
  .el-form-item__label {
    width: 100px;
  }
  
  .el-form-item__content {
    margin-left: 110px !important;
  }
}
</style>