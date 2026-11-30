import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
})

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required.').max(255, 'Name is too long.'),
    email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
    password: z.string().min(8, 'Use at least 8 characters.').max(255, 'Password is too long.'),
    password_confirmation: z.string().min(1, 'Confirm your password.'),
  })
  .refine((values) => values.password === values.password_confirmation, {
    path: ['password_confirmation'],
    message: 'Passwords do not match.',
  })

export const noteSchema = z.object({
  title: z.string().trim().min(1, 'A title is required.').max(255, 'The title is too long.'),
  tags: z.array(z.string().min(1).max(30)).max(30, 'A note may have at most 30 tags.'),
})

export const shareSchema = z.object({
  email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
})

export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>
export type NoteValues = z.infer<typeof noteSchema>
export type ShareValues = z.infer<typeof shareSchema>
