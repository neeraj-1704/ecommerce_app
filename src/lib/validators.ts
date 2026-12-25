import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    phone: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^[+\d][\d\s-]{7,15}$/.test(v), 'Enter a valid phone number'),
    password: z
      .string()
      .min(6, 'Password must be at least 6 characters')
      .regex(/[A-Za-z]/, 'Must contain at least one letter')
      .regex(/\d/, 'Must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Recipient name is required'),
  phone: z
    .string()
    .trim()
    .min(1, 'Phone number is required')
    .regex(/^[+\d][\d\s-]{7,15}$/, 'Enter a valid phone number'),
  street: z.string().trim().min(5, 'Street address is required'),
  apartment: z.string().trim().optional(),
  city: z.string().trim().min(2, 'City is required'),
  postalCode: z
    .string()
    .trim()
    .min(4, 'Postal code is required')
    .max(10, 'Postal code is too long'),
  deliverySlot: z.enum(['express-30m', 'today-evening', 'tomorrow-morning', 'tomorrow-evening']),
  paymentMethod: z.enum(['card', 'upi', 'cod']),
  cardLast4: z.string().optional(),
  upiId: z.string().optional(),
  notes: z.string().max(240, 'Keep delivery notes under 240 characters').optional(),
}).superRefine((data, ctx) => {
  if (data.paymentMethod === 'upi' && (!data.upiId || !data.upiId.includes('@'))) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Enter a valid UPI ID (e.g. name@bank)',
      path: ['upiId'],
    });
  }
});

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export const promoSchema = z.object({
  code: z.string().trim().min(2, 'Enter a promo code').max(20, 'Invalid promo code'),
});

export type PromoFormValues = z.infer<typeof promoSchema>;

export const reviewSchema = z.object({
  authorName: z.string().trim().min(2, 'Enter your name'),
  rating: z.number().min(1, 'Please select a star rating').max(5),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(80, 'Keep title concise'),
  comment: z
    .string()
    .trim()
    .min(10, 'Write at least 10 characters about this product')
    .max(500, 'Keep review under 500 characters'),
});

export type ReviewFormValues = z.infer<typeof reviewSchema>;

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(80, 'Name is too long'),
  brand: z.string().trim().min(2, 'Brand is required').max(50, 'Brand is too long'),
  category: z.enum([
    'fruits-veg',
    'dairy-eggs',
    'bakery',
    'pantry',
    'beverages',
    'snacks',
    'household',
    'personal-care',
  ]),
  price: z.coerce.number().positive('Price must be greater than 0').max(1000, 'Price looks too high'),
  originalPrice: z.union([z.coerce.number().positive(), z.literal(''), z.nan()]).optional(),
  unit: z.string().trim().min(1, 'Unit is required (e.g. 500 g, 1 L)'),
  image: z
    .string()
    .trim()
    .refine(
      (val) => val.startsWith('data:image/') || /^https?:\/\/.+/.test(val),
      'Upload an image file or enter a valid http(s) URL'
    ),
  stockCount: z.coerce.number().int('Must be a whole number').min(0, 'Stock cannot be negative'),
  description: z.string().trim().min(10, 'Add a short description (10+ characters)'),
  isOrganic: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

export type ProductFormValues = z.infer<typeof productSchema>;
