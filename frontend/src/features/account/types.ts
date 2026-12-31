export interface Paginated<T> {
  items: T[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export interface ChildProfile {
  id: string
  name: string
  educationLevel: string
  grade: string | null
  learningNotes: string | null
}

export interface MyRequest {
  id: string
  subject: string
  educationLevel: string
  description: string
  learningMode: string
  location: string | null
  country: string | null
  city: string | null
  preferredDays: string | null
  preferredTime: string | null
  budget: string | null
  additionalInfo: string | null
  status: string
  createdAt: string
  child: { id: string; name: string } | null
  tutor: { displayName: string; headline: string; slug: string | null; profilePhotoUrl: string | null } | null
}

export interface Payment {
  id: string
  amount: string
  currency: string
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED'
  createdAt: string
}

export interface MyRequestDetail extends MyRequest {
  events: { id: string; toStatus: string; note: string | null; createdAt: string }[]
  paymentIntents: Payment[]
  onlinePaymentAvailable: boolean
}

export interface AppNotification {
  id: string
  title: string
  body: string
  link: string | null
  readAt: string | null
  createdAt: string
}

export interface Assignment {
  id: string
  status: string
  message: string | null
  createdAt: string
  request: {
    subject: string
    educationLevel: string
    description: string
    learningMode: string
    city: string | null
    country: string | null
    preferredDays: string | null
    preferredTime: string | null
    budget: string | null
    clientName: string
  }
  contact: {
    fullName: string
    phone: string
    telegramUsername: string | null
    email: string | null
    location: string | null
    child: { name: string; educationLevel: string; grade: string | null; learningNotes: string | null } | null
  } | null
}
