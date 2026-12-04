'use client'

import * as React from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { format } from 'date-fns'
import { useRouter } from 'next/navigation'
import { Button, cn } from '@vexeviet/ui'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ProvinceSelect } from '@/components/ui/province-select'
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarDays,
  Loader2,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Search,
  Users,
} from 'lucide-react'
import {
  buildSearchUrl,
  clampPassengers,
  compareCalendarDays,
  formatLocalDateParam,
  getQuickDatePresets,
  isSameLocalDay,
  MAX_SEARCH_PASSENGERS,
  MIN_SEARCH_PASSENGERS,
  saveRecentSearch,
  startOfLocalDay,
  type TripType,
} from '../searchUtils'

const searchFormSchema = z
  .object({
    tripType: z.enum(['one-way', 'round-trip']).default('one-way'),
    origin: z.string().min(1, 'Vui lòng chọn điểm đi'),
    destination: z.string().min(1, 'Vui lòng chọn điểm đến'),
    departureDate: z
      .date({
        message: 'Vui lòng chọn ngày đi',
      })
      .refine((date) => compareCalendarDays(date, new Date()) >= 0, {
        message: 'Ngày đi không thể ở quá khứ',
      }),
    returnDate: z.date().optional(),
    passengers: z
      .number({ message: 'Vui lòng chọn số hành khách' })
      .int('Số hành khách phải là số nguyên')
      .min(MIN_SEARCH_PASSENGERS, `Tối thiểu ${MIN_SEARCH_PASSENGERS} hành khách`)
      .max(MAX_SEARCH_PASSENGERS, `Tối đa ${MAX_SEARCH_PASSENGERS} hành khách`),
  })
  .refine(
    (data) => {
      if (data.origin && data.destination) {
        return data.origin.trim().toLowerCase() !== data.destination.trim().toLowerCase()
      }
      return true
    },
    {
      message: 'Điểm đến phải khác điểm đi',
      path: ['destination'],
    }
  )
  .refine(
    (data) => {
      if (data.tripType === 'round-trip') {
        return Boolean(data.returnDate)
      }
      return true
    },
    {
      message: 'Vui lòng chọn ngày về cho chuyến khứ hồi',
      path: ['returnDate'],
    }
  )
  .refine(
    (data) => {
      if (data.tripType === 'round-trip' && data.returnDate && data.departureDate) {
        return compareCalendarDays(data.returnDate, data.departureDate) >= 0
      }
      return true
    },
    {
      message: 'Ngày về phải bằng hoặc sau ngày đi',
      path: ['returnDate'],
    }
  )

export type SearchFormValues = z.infer<typeof searchFormSchema>

export interface SearchFormProps {
  initialValues?: Partial<SearchFormValues>
  onSubmit?: (values: SearchFormValues) => void
  isLoading?: boolean
  className?: string
  compact?: boolean
}

export function SearchForm({
  initialValues,
  onSubmit,
  isLoading = false,
  className = '',
  compact = false,
}: SearchFormProps) {
  const router = useRouter()

  const initialTripType: TripType =
    initialValues?.tripType === 'round-trip' || Boolean(initialValues?.returnDate)
      ? 'round-trip'
      : 'one-way'
  const initialOrigin = initialValues?.origin || ''
  const initialDestination = initialValues?.destination || ''
  const initialDepartureTime = initialValues?.departureDate?.getTime()
  const initialReturnTime = initialValues?.returnDate?.getTime()
  const initialPassengers = clampPassengers(initialValues?.passengers ?? 1)

  const {
    handleSubmit,
    formState: { errors },
    setValue,
    getValues,
    reset,
    watch,
    control,
    clearErrors,
  } = useForm<SearchFormValues>({
    resolver: zodResolver(searchFormSchema),
    defaultValues: {
      tripType: initialTripType,
      origin: initialOrigin,
      destination: initialDestination,
      departureDate: initialDepartureTime ? new Date(initialDepartureTime) : undefined,
      returnDate: initialReturnTime ? new Date(initialReturnTime) : undefined,
      passengers: initialPassengers,
    },
  })

  const [tripType, setTripType] = React.useState<TripType>(initialTripType)
  const departureDate = watch('departureDate')
  const returnDate = watch('returnDate')
  const passengers = watch('passengers')

  const [departureDateOpen, setDepartureDateOpen] = React.useState(false)
  const [returnDateOpen, setReturnDateOpen] = React.useState(false)
  const [clientToday, setClientToday] = React.useState<Date | null>(null)
  const prevInitialKeyRef = React.useRef(
    `${initialTripType}|${initialOrigin}|${initialDestination}|${initialDepartureTime ?? ''}|${initialReturnTime ?? ''}|${initialPassengers}`
  )

  React.useEffect(() => {
    setClientToday(startOfLocalDay(new Date()))
  }, [])

  React.useEffect(() => {
    const nextKey = `${initialTripType}|${initialOrigin}|${initialDestination}|${initialDepartureTime ?? ''}|${initialReturnTime ?? ''}|${initialPassengers}`
    if (prevInitialKeyRef.current === nextKey) return
    prevInitialKeyRef.current = nextKey
    setTripType(initialTripType)
    reset({
      tripType: initialTripType,
      origin: initialOrigin,
      destination: initialDestination,
      departureDate: initialDepartureTime ? new Date(initialDepartureTime) : undefined,
      returnDate: initialReturnTime ? new Date(initialReturnTime) : undefined,
      passengers: initialPassengers,
    })
  }, [
    initialTripType,
    initialOrigin,
    initialDestination,
    initialDepartureTime,
    initialReturnTime,
    initialPassengers,
    reset,
  ])

  const quickPresets = React.useMemo(
    () => (clientToday ? getQuickDatePresets(clientToday) : null),
    [clientToday]
  )

  const handleTripTypeChange = (nextType: TripType) => {
    setTripType(nextType)
    setValue('tripType', nextType, { shouldValidate: false, shouldDirty: true })
    if (nextType === 'one-way') {
      setValue('returnDate', undefined, { shouldValidate: false })
      clearErrors('returnDate')
    }
  }

  const handleSwapLocations = () => {
    const currentOrigin = getValues('origin')
    const currentDestination = getValues('destination')
    setValue('origin', currentDestination, { shouldValidate: true })
    setValue('destination', currentOrigin, { shouldValidate: true })
  }

  const handleSelectDepartureDate = (date: Date) => {
    const normalized = startOfLocalDay(date)
    setValue('departureDate', normalized, { shouldValidate: true })
    const currentReturn = getValues('returnDate')
    if (currentReturn && compareCalendarDays(currentReturn, normalized) < 0) {
      setValue('returnDate', normalized, { shouldValidate: true })
    }
    setDepartureDateOpen(false)
  }

  const handleQuickDateClick = (presetId: 'today' | 'tomorrow' | 'weekend') => {
    const presets = getQuickDatePresets(new Date())
    const target = presets.find((p) => p.id === presetId)
    if (target) {
      handleSelectDepartureDate(target.date)
    }
  }

  const handleStepPassengers = (delta: number) => {
    const next = clampPassengers((passengers || 1) + delta)
    setValue('passengers', next, { shouldValidate: true })
  }

  const handleFormSubmit = (data: SearchFormValues) => {
    const effectiveTripType: TripType = data.tripType === 'round-trip' ? 'round-trip' : 'one-way'
    const normalizedData: SearchFormValues = {
      ...data,
      tripType: effectiveTripType,
      returnDate: effectiveTripType === 'round-trip' ? data.returnDate : undefined,
      passengers: clampPassengers(data.passengers),
    }

    saveRecentSearch({
      origin: normalizedData.origin,
      destination: normalizedData.destination,
      departureDate: formatLocalDateParam(normalizedData.departureDate),
      returnDate: normalizedData.returnDate
        ? formatLocalDateParam(normalizedData.returnDate)
        : undefined,
      tripType: effectiveTripType,
      passengers: normalizedData.passengers,
    })

    if (onSubmit) {
      onSubmit(normalizedData)
      return
    }

    router.push(
      buildSearchUrl({
        origin: normalizedData.origin,
        destination: normalizedData.destination,
        departureDate: normalizedData.departureDate,
        returnDate: normalizedData.returnDate,
        tripType: effectiveTripType,
        passengers: normalizedData.passengers,
      })
    )
  }

  const isRoundTrip = tripType === 'round-trip'
  const minReturnDate = departureDate
    ? startOfLocalDay(departureDate)
    : clientToday ?? startOfLocalDay(new Date())

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className={cn('search-form overflow-visible gap-4!', className)}
      noValidate
    >
      {/* Top row: Trip type toggle & Quick date shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="group"
          aria-label="Loại hành trình"
          className="inline-flex rounded-xl border border-border bg-muted/60 p-1"
        >
          <button
            type="button"
            disabled={isLoading}
            aria-pressed={!isRoundTrip}
            data-active={!isRoundTrip ? 'true' : 'false'}
            onClick={() => handleTripTypeChange('one-way')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold',
              !isRoundTrip
                ? 'bg-primary text-primary-foreground shadow-2xs'
                : 'bg-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            <ArrowRight size={13} aria-hidden="true" />
            <span>Một chiều</span>
          </button>
          <button
            type="button"
            disabled={isLoading}
            aria-pressed={isRoundTrip}
            data-active={isRoundTrip ? 'true' : 'false'}
            onClick={() => handleTripTypeChange('round-trip')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold',
              isRoundTrip
                ? 'bg-primary text-primary-foreground shadow-2xs'
                : 'bg-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            <ArrowLeftRight size={13} aria-hidden="true" />
            <span>Khứ hồi</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Chọn nhanh ngày đi">
          <span className="text-[11px] font-semibold text-muted-foreground">Đi nhanh:</span>
          {(['today', 'tomorrow', 'weekend'] as const).map((presetId) => {
            const label =
              presetId === 'today'
                ? 'Hôm nay'
                : presetId === 'tomorrow'
                  ? 'Ngày mai'
                  : 'Cuối tuần'
            const presetDate = quickPresets?.find((p) => p.id === presetId)?.date
            const isSelected = Boolean(presetDate && isSameLocalDay(departureDate, presetDate))
            return (
              <button
                key={presetId}
                type="button"
                disabled={isLoading}
                aria-pressed={isSelected}
                onClick={() => handleQuickDateClick(presetId)}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors',
                  isSelected
                    ? 'border-primary bg-accent text-accent-foreground'
                    : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:bg-accent/50 hover:text-foreground'
                )}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Search Fields Grid */}
      <div
        className={cn(
          'grid grid-cols-1 gap-4 overflow-visible sm:grid-cols-2',
          isRoundTrip ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
        )}
      >
        {/* Origin */}
        <div className="search-field province-field relative">
          <label className="search-field-label">
            <MapPin aria-hidden="true" />
            <span>Điểm đi</span>
          </label>
          <Controller
            name="origin"
            control={control}
            render={({ field }) => (
              <ProvinceSelect
                value={field.value}
                onValueChange={field.onChange}
                placeholder="Chọn điểm đi"
                disabled={isLoading}
                error={errors.origin?.message}
              />
            )}
          />
          <button
            type="button"
            onClick={handleSwapLocations}
            disabled={isLoading}
            className="swap-button top-[calc(50%+14px)]! right-[-18px]! h-8! w-8! rounded-full! border! border-border! bg-card! text-muted-foreground! shadow-xs! transition-colors hover:border-primary! hover:bg-accent! hover:text-primary!"
            aria-label="Hoán đổi điểm đi và điểm đến"
          >
            <ArrowLeftRight size={14} aria-hidden="true" />
          </button>
        </div>

        {/* Destination */}
        <div className="search-field">
          <label className="search-field-label">
            <Navigation aria-hidden="true" />
            <span>Điểm đến</span>
          </label>
          <Controller
            name="destination"
            control={control}
            render={({ field }) => (
              <ProvinceSelect
                value={field.value}
                onValueChange={field.onChange}
                placeholder="Chọn điểm đến"
                disabled={isLoading}
                error={errors.destination?.message}
              />
            )}
          />
        </div>

        {/* Departure Date */}
        <div className="search-field">
          <label className="search-field-label">
            <CalendarDays aria-hidden="true" />
            <span>Ngày đi</span>
          </label>
          <Popover open={departureDateOpen} onOpenChange={setDepartureDateOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                disabled={isLoading}
                className={cn(
                  'search-control flex items-center justify-start border border-input bg-field text-left',
                  !departureDate && 'text-steel',
                  departureDate && 'font-semibold'
                )}
              >
                <CalendarDays size={16} className="mr-2.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">
                  {departureDate ? format(departureDate, 'dd/MM/yyyy') : 'Chọn ngày đi'}
                </span>
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={departureDate}
                onSelect={(date) => {
                  if (date) handleSelectDepartureDate(date)
                }}
                disabled={(date: Date) =>
                  compareCalendarDays(date, clientToday ?? new Date()) < 0
                }
                initialFocus
              />
            </PopoverContent>
          </Popover>
          {errors.departureDate && (
            <p className="search-field-error">{errors.departureDate.message}</p>
          )}
        </div>

        {/* Return Date (Round-trip only) */}
        {isRoundTrip && (
          <div className="search-field">
            <label className="search-field-label">
              <CalendarDays aria-hidden="true" />
              <span>Ngày về</span>
            </label>
            <Popover open={returnDateOpen} onOpenChange={setReturnDateOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  disabled={isLoading}
                  className={cn(
                    'search-control flex items-center justify-start border border-input bg-field text-left',
                    !returnDate && 'text-steel',
                    returnDate && 'font-semibold'
                  )}
                >
                  <CalendarDays size={16} className="mr-2.5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate">
                    {returnDate ? format(returnDate, 'dd/MM/yyyy') : 'Chọn ngày về'}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={returnDate}
                  defaultMonth={returnDate ?? departureDate ?? clientToday ?? undefined}
                  onSelect={(date) => {
                    if (date) {
                      setValue('returnDate', startOfLocalDay(date), { shouldValidate: true })
                      setReturnDateOpen(false)
                    }
                  }}
                  disabled={(date: Date) => compareCalendarDays(date, minReturnDate) < 0}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            {errors.returnDate && (
              <p className="search-field-error">{errors.returnDate.message}</p>
            )}
          </div>
        )}

        {/* Passengers Stepper (1 - 5) */}
        <div className="search-field">
          <span id="search-passengers-label" className="search-field-label">
            <Users aria-hidden="true" />
            <span>Số khách (1–5)</span>
          </span>
          <div
            role="group"
            aria-labelledby="search-passengers-label"
            className="flex min-h-[42px] items-center justify-between rounded-lg border border-input bg-field px-2"
          >
            <button
              type="button"
              disabled={isLoading || passengers <= MIN_SEARCH_PASSENGERS}
              onClick={() => handleStepPassengers(-1)}
              aria-label="Giảm số hành khách"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:border-primary hover:bg-accent hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus size={14} aria-hidden="true" />
            </button>
            <span
              className="px-2 text-sm font-bold tabular-nums text-foreground"
              aria-live="polite"
            >
              {passengers} khách
            </span>
            <button
              type="button"
              disabled={isLoading || passengers >= MAX_SEARCH_PASSENGERS}
              onClick={() => handleStepPassengers(1)}
              aria-label="Tăng số hành khách"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:border-primary hover:bg-accent hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={14} aria-hidden="true" />
            </button>
          </div>
          {errors.passengers && (
            <p className="search-field-error">{errors.passengers.message}</p>
          )}
        </div>
      </div>

      {/* Footer / Submit */}
      <div className={cn('search-form-footer', compact ? 'pt-0!' : 'pt-1')}>
        <div className="search-form-note">
          <span>Chọn tối đa {MAX_SEARCH_PASSENGERS} ghế/lần</span>
          <span>500+ tuyến toàn quốc</span>
          <span>Hủy miễn phí trước 24h</span>
        </div>
        <Button
          type="submit"
          size="lg"
          disabled={isLoading}
          aria-busy={isLoading}
          className="search-submit rounded-xl! px-7!"
        >
          {isLoading ? (
            <>
              <Loader2 size={18} className="mr-2 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Đang tìm...
            </>
          ) : (
            <>
              <Search size={18} className="mr-2" aria-hidden="true" />
              Tìm chuyến xe
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
