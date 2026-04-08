'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { updateProfileSchema, type UpdateProfileInput } from '@/lib/validations/profile';
import { updateProfile } from '@/lib/actions/profile';
import { checkUsernameAvailable } from '@/lib/actions/auth';
import { useDebounce } from '@/hooks/use-debounce';

type ProfileEditFormProps = {
  currentUsername: string | null;
  currentBio: string | null;
  currentAvatarUrl: string | null;
  currentVisibility: 'PUBLIC' | 'FRIENDS_ONLY' | 'PRIVATE';
};

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken';

export function ProfileEditForm({
  currentUsername,
  currentBio,
  currentAvatarUrl,
  currentVisibility,
}: ProfileEditFormProps) {
  const t = useTranslations('profile');
  const tAuth = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const router = useRouter();

  const [serverError, setServerError] = useState<string | null>(null);
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      username: currentUsername ?? '',
      bio: currentBio ?? '',
      avatarUrl: currentAvatarUrl ?? '',
      visibility: currentVisibility,
    },
  });

  const watchedUsername = watch('username');
  const debouncedUsername = useDebounce(watchedUsername ?? '', 300);

  useEffect(() => {
    if (!debouncedUsername || debouncedUsername === currentUsername) {
      setUsernameStatus('idle');
      return;
    }
    if (debouncedUsername.length < 3 || debouncedUsername.length > 20) {
      setUsernameStatus('idle');
      return;
    }

    setUsernameStatus('checking');
    checkUsernameAvailable(debouncedUsername).then(({ available }) => {
      setUsernameStatus(available ? 'available' : 'taken');
    });
  }, [debouncedUsername, currentUsername]);

  async function onSubmit(data: UpdateProfileInput) {
    setServerError(null);
    const result = await updateProfile(data);
    if (!result.success) {
      if (result.error === 'USERNAME_TAKEN') {
        setServerError(tAuth('errors.usernameTaken'));
      } else {
        setServerError(tAuth('errors.generic'));
      }
      return;
    }
    toast.success(t('editSaved'));
    router.push(`/${locale}/profile`);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {serverError && (
        <Alert variant="destructive">
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      {/* Username */}
      <div className="space-y-2">
        <Label htmlFor="username">{t('editUsername')}</Label>
        <div className="relative">
          <Input id="username" {...register('username')} autoComplete="username" className="pr-9" />
          <span className="absolute right-3 top-1/2 -translate-y-1/2">
            {usernameStatus === 'checking' && (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            )}
            {usernameStatus === 'available' && <CheckCircle2 className="h-4 w-4 text-green-500" />}
            {usernameStatus === 'taken' && <XCircle className="h-4 w-4 text-destructive" />}
          </span>
        </div>
        {errors.username && <p className="text-xs text-destructive">{errors.username.message}</p>}
        {usernameStatus === 'taken' && !errors.username && (
          <p className="text-xs text-destructive">{tAuth('usernameTaken')}</p>
        )}
      </div>

      {/* Bio */}
      <div className="space-y-2">
        <Label htmlFor="bio">{t('editBio')}</Label>
        <Textarea id="bio" rows={3} placeholder={t('bioPlaceholder')} {...register('bio')} />
        {errors.bio && <p className="text-xs text-destructive">{errors.bio.message}</p>}
      </div>

      {/* Avatar URL */}
      <div className="space-y-2">
        <Label htmlFor="avatarUrl">{t('editAvatarUrl')}</Label>
        <Input
          id="avatarUrl"
          type="url"
          placeholder={t('editAvatarUrlPlaceholder')}
          {...register('avatarUrl')}
        />
        {errors.avatarUrl && <p className="text-xs text-destructive">{errors.avatarUrl.message}</p>}
      </div>

      {/* Visibility */}
      <div className="space-y-2">
        <Label>{t('editPrivacy')}</Label>
        <Select
          defaultValue={currentVisibility}
          onValueChange={(val) =>
            setValue('visibility', val as 'PUBLIC' | 'FRIENDS_ONLY' | 'PRIVATE')
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PUBLIC">{t('privacy.PUBLIC')}</SelectItem>
            <SelectItem value="FRIENDS_ONLY">{t('privacy.FRIENDS_ONLY')}</SelectItem>
            <SelectItem value="PRIVATE">{t('privacy.PRIVATE')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button type="submit" disabled={isSubmitting || usernameStatus === 'taken'}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {tCommon('save')}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push(`/${locale}/profile`)}>
          {tCommon('cancel')}
        </Button>
      </div>
    </form>
  );
}
