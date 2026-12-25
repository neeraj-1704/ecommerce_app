import { describe, expect, it } from 'vitest';
import {
  checkoutSchema,
  loginSchema,
  productSchema,
  registerSchema,
  reviewSchema,
} from '../validators';

describe('checkoutSchema', () => {
  const validCheckout = {
    fullName: 'Alex Morgan',
    phone: '+1 555 234 5678',
    street: '742 Evergreen Terrace',
    apartment: 'Apt 4B',
    city: 'Springfield',
    postalCode: '62704',
    deliverySlot: 'today-evening' as const,
    paymentMethod: 'card' as const,
    upiId: '',
    notes: 'Leave at porch',
  };

  it('accepts valid card checkout data', () => {
    expect(checkoutSchema.safeParse(validCheckout).success).toBe(true);
  });

  it('requires a valid UPI ID when paymentMethod is upi', () => {
    const missingUpi = checkoutSchema.safeParse({
      ...validCheckout,
      paymentMethod: 'upi',
      upiId: '',
    });
    expect(missingUpi.success).toBe(false);

    const badUpi = checkoutSchema.safeParse({
      ...validCheckout,
      paymentMethod: 'upi',
      upiId: 'not-a-upi',
    });
    expect(badUpi.success).toBe(false);

    const goodUpi = checkoutSchema.safeParse({
      ...validCheckout,
      paymentMethod: 'upi',
      upiId: 'success@razorpay',
    });
    expect(goodUpi.success).toBe(true);
  });

  it('rejects missing address or invalid phone numbers', () => {
    const bad = checkoutSchema.safeParse({
      ...validCheckout,
      phone: 'abc',
      street: '12',
    });
    expect(bad.success).toBe(false);
  });
});

describe('auth schemas', () => {
  it('validates login email and password length', () => {
    expect(loginSchema.safeParse({ email: 'demo@freshcart.com', password: 'password123' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'bad', password: '123' }).success).toBe(false);
  });

  it('validates matching passwords on registration', () => {
    const mismatch = registerSchema.safeParse({
      name: 'Alex Morgan',
      email: 'alex@example.com',
      password: 'password1',
      confirmPassword: 'password2',
    });
    expect(mismatch.success).toBe(false);

    const valid = registerSchema.safeParse({
      name: 'Alex Morgan',
      email: 'alex@example.com',
      password: 'password1',
      confirmPassword: 'password1',
    });
    expect(valid.success).toBe(true);
  });
});

describe('reviewSchema & productSchema', () => {
  it('validates product review rating and comment length', () => {
    expect(
      reviewSchema.safeParse({
        authorName: 'Maya',
        rating: 5,
        title: 'Fresh!',
        comment: 'Everything arrived crisp and very fresh.',
      }).success
    ).toBe(true);

    expect(
      reviewSchema.safeParse({
        authorName: 'M',
        rating: 0,
        title: 'No',
        comment: 'Short',
      }).success
    ).toBe(false);
  });

  it('validates admin product form values', () => {
    expect(
      productSchema.safeParse({
        name: 'Organic Bananas',
        brand: 'SunFarms',
        category: 'fruits-veg',
        price: 2.99,
        originalPrice: '',
        unit: '1 bunch',
        image: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e',
        stockCount: 20,
        description: 'Sweet organic bananas picked fresh this morning.',
        isOrganic: true,
      }).success
    ).toBe(true);
  });
});
