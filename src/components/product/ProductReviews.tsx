import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, MessageSquare, Star } from 'lucide-react';
import { useAddReview, useReviews } from '../../hooks/useQueries';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { reviewSchema, type ReviewFormValues } from '../../lib/validators';
import { sanitizeUserText } from '../../lib/security';
import { cn, formatDate } from '../../lib/utils';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';

interface ProductReviewsProps {
  productId: string;
  baseRating: number;
  baseReviewCount: number;
}

export function ProductReviews({
  productId,
  baseRating,
  baseReviewCount,
}: ProductReviewsProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { data: reviews = [], isLoading } = useReviews(productId);
  const addReview = useAddReview();
  const [hoveredStar, setHoveredStar] = useState(0);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      authorName: user?.name ?? '',
      rating: 5,
      title: '',
      comment: '',
    },
  });

  const selectedRating = watch('rating');

  const avgRating =
    reviews.length > 0
      ? ((baseRating * Math.min(baseReviewCount, 10) + reviews.reduce((s, r) => s + r.rating, 0)) /
          (Math.min(baseReviewCount, 10) + reviews.length))
      : baseRating;

  const onSubmit = async (values: ReviewFormValues) => {
    try {
      await addReview.mutateAsync({
        productId,
        authorName: sanitizeUserText(values.authorName),
        rating: values.rating,
        title: sanitizeUserText(values.title),
        comment: sanitizeUserText(values.comment),
      });
      showToast({
        variant: 'success',
        title: 'Review submitted',
        description: 'Thank you for sharing your feedback!',
      });
      reset({
        authorName: user?.name ?? '',
        rating: 5,
        title: '',
        comment: '',
      });
    } catch {
      showToast({
        variant: 'error',
        title: 'Could not submit review',
        description: 'Please try again.',
      });
    }
  };

  return (
    <section className="mt-14 border-t border-stone-200 pt-10 dark:border-stone-800">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
            Customer Reviews &amp; Ratings
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Real feedback from FreshCart shoppers.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-2.5 dark:border-stone-800 dark:bg-stone-900">
          <span className="text-3xl font-extrabold text-stone-900 tabular-nums dark:text-stone-100">
            {avgRating.toFixed(1)}
          </span>
          <div>
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={cn(
                    'h-4 w-4',
                    star <= Math.round(avgRating)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-stone-300 dark:text-stone-700'
                  )}
                />
              ))}
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {baseReviewCount + reviews.length} total ratings
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Write a review form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
            noValidate
          >
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Write a review
            </h3>

            {/* Star picker */}
            <div className="mt-4">
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                Your rating
              </label>
              <div className="mt-1.5 flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = star <= (hoveredStar || selectedRating);
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoveredStar(star)}
                      onMouseLeave={() => setHoveredStar(0)}
                      onClick={() => setValue('rating', star, { shouldValidate: true })}
                      aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
                      className="rounded-md p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={cn(
                          'h-6 w-6',
                          filled
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-stone-300 dark:text-stone-700'
                        )}
                      />
                    </button>
                  );
                })}
                <span className="ml-2 text-xs font-semibold text-stone-500 dark:text-stone-400">
                  {selectedRating} / 5
                </span>
              </div>
              {errors.rating && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.rating.message}</p>
              )}
            </div>

            <div className="mt-4 space-y-3.5">
              <Input
                label="Your name"
                placeholder="Alex Morgan"
                error={errors.authorName?.message}
                {...register('authorName')}
              />

              <Input
                label="Review title"
                placeholder="Fresh quality, great taste!"
                error={errors.title?.message}
                {...register('title')}
              />

              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Review
                </label>
                <textarea
                  rows={3}
                  placeholder="Share what you liked about freshness, packaging, or value..."
                  className={cn(
                    'mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 dark:bg-stone-800 dark:text-stone-100 dark:placeholder:text-stone-500',
                    errors.comment
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-500 dark:focus:ring-rose-900/50'
                      : 'border-stone-300 focus:border-emerald-500 focus:ring-emerald-100 dark:border-stone-700 dark:focus:ring-emerald-900/50'
                  )}
                  {...register('comment')}
                />
                {errors.comment && (
                  <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                    {errors.comment.message}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" isLoading={addReview.isPending}>
                Submit Review
              </Button>
            </div>
          </form>
        </div>

        {/* Review list */}
        <div className="space-y-3 lg:col-span-7">
          {isLoading ? (
            Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-2xl" />
            ))
          ) : reviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center dark:border-stone-700 dark:bg-stone-900">
              <MessageSquare className="h-8 w-8 text-stone-400" />
              <p className="mt-3 text-sm font-bold text-stone-900 dark:text-stone-100">
                No written reviews yet
              </p>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                Be the first to share your thoughts on this product.
              </p>
            </div>
          ) : (
            reviews.map((review) => (
              <article
                key={review.id}
                className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-stone-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={cn(
                            'h-3.5 w-3.5',
                            star <= review.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-stone-300 dark:text-stone-700'
                          )}
                        />
                      ))}
                    </div>
                    <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                      {review.title}
                    </h4>
                  </div>
                  <span className="text-[11px] text-stone-400 dark:text-stone-500">
                    {formatDate(review.createdAt)}
                  </span>
                </div>

                <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                  {review.comment}
                </p>

                <div className="mt-3 flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span className="font-semibold text-stone-700 dark:text-stone-200">
                    {review.authorName}
                  </span>
                  {review.verifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified shopper
                    </span>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
