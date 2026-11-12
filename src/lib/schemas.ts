import { z } from 'zod'

// Mirrors the backend validation (RegisterRequest, VerifyEmailRequest, ...) so most mistakes are caught before a request

export const emailSchema = z.string().trim().min(1, 'Vui lòng nhập email').email('Email không hợp lệ')

export const studentEmailSchema = emailSchema
  .max(150, 'Email quá dài')
  .refine((email) => email.toLowerCase().endsWith('.edu.vn'), 'Vui lòng dùng email sinh viên (đuôi .edu.vn)')

export const passwordSchema = z
  .string()
  .min(8, 'Mật khẩu tối thiểu 8 ký tự')
  .max(72, 'Mật khẩu tối đa 72 ký tự')

export const codeSchema = z.string().trim().regex(/^\d{6}$/, 'Mã gồm 6 chữ số')
