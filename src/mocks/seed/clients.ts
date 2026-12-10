import { fromDirhams } from '@/lib/money'
import type { Case, Client } from '@/types'
import { SEED_IDS } from './ids'

const C = SEED_IDS.clients
const K = SEED_IDS.cases
const at = (date: string) => `${date}T09:00:00.000Z`

export function buildSeedClients(): Client[] {
  return [
    {
      id: C.nourTrading,
      code: 'CL-0001',
      kind: 'company',
      name: 'شركة النور للتجارة ذ.م.م',
      nameEn: 'Al Nour Trading LLC',
      idNumber: 'رخصة تجارية 784512',
      trn: '100234567800003',
      phone: '+97142223344',
      email: 'accounts@alnour.example',
      address: 'ديرة، دبي',
      isActive: true,
      createdAt: at('2026-09-01'),
      updatedAt: at('2026-09-01'),
    },
    {
      id: C.ahmedKhalid,
      code: 'CL-0002',
      kind: 'individual',
      name: 'أحمد خالد المنصوري',
      nameEn: 'Ahmed Khalid Al Mansouri',
      idNumber: '784-1985-1234567-1',
      phone: '+971501112233',
      isActive: true,
      createdAt: at('2026-09-25'),
      updatedAt: at('2026-09-25'),
    },
    {
      id: C.mariamSaeed,
      code: 'CL-0003',
      kind: 'individual',
      name: 'مريم سعيد الكتبي',
      nameEn: 'Mariam Saeed Al Ketbi',
      idNumber: '784-1990-7654321-2',
      phone: '+971559998877',
      email: 'mariam@example.com',
      isActive: true,
      createdAt: at('2026-10-15'),
      updatedAt: at('2026-10-15'),
    },
    {
      id: C.ufuqContracting,
      code: 'CL-0004',
      kind: 'company',
      name: 'الأفق للمقاولات',
      nameEn: 'Al Ufuq Contracting',
      phone: '+97143334455',
      notes: 'موكل محتمل — بانتظار قبول عرض السعر.',
      isActive: true,
      createdAt: at('2026-11-28'),
      updatedAt: at('2026-11-28'),
    },
  ]
}

export function buildSeedCases(): Case[] {
  return [
    {
      id: K.nourCommercial,
      fileNo: 'CS-2026-0001',
      clientId: C.nourTrading,
      title: 'مطالبة بقيمة بضائع موردة',
      type: 'commercial',
      stage: 'first_instance',
      status: 'open',
      court: 'محاكم دبي — المحكمة الابتدائية',
      courtCaseNo: '2154/2026 تجاري جزئي',
      opponent: 'مؤسسة الريان للتوريدات',
      openedAt: '2026-09-10',
      agreedFee: fromDirhams(20_000),
      createdAt: at('2026-09-10'),
      updatedAt: at('2026-09-10'),
    },
    {
      id: K.ahmedCivil,
      fileNo: 'CS-2026-0002',
      clientId: C.ahmedKhalid,
      title: 'دعوى تعويض عن أضرار حادث',
      type: 'civil',
      stage: 'first_instance',
      status: 'open',
      court: 'محاكم دبي — المحكمة الابتدائية',
      courtCaseNo: '987/2026 مدني كلي',
      opponent: 'شركة التأمين المتحدة',
      openedAt: '2026-10-01',
      agreedFee: fromDirhams(15_000),
      createdAt: at('2026-10-01'),
      updatedAt: at('2026-10-01'),
    },
    {
      id: K.mariamFamily,
      fileNo: 'CS-2026-0003',
      clientId: C.mariamSaeed,
      title: 'دعوى نفقة وحضانة',
      type: 'personal_status',
      stage: 'pre_litigation',
      status: 'open',
      court: 'محاكم دبي — محكمة الأحوال الشخصية',
      opponent: 'الزوج',
      openedAt: '2026-10-20',
      createdAt: at('2026-10-20'),
      updatedAt: at('2026-10-20'),
    },
  ]
}
