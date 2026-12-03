'use client'

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { FieldError, FieldLabel, useDocumentInfo, useField, useFormFields, useLocale } from '@payloadcms/ui'

import {
  mapWingsGoCurationPreview,
  resolveWingsGoCurationPreview,
  type CurationPreviewProduct,
  type CurationPreviewDeparture,
  type CurationPreviewWrapper,
} from '@/tours/wingsGoCurationPreview'
import { TourSortableCard } from './TourSortableCard'
import { TourPickerModal } from './TourPickerModal'
import { LiveSimulatorPreview } from './LiveSimulatorPreview'
import type { CuratedTourCardData, TourPickerCandidate } from './types'
import './index.scss'

type RelationshipItem = number | string | { id?: number | string | null }

interface Props {
  field?: {
    label?: string
    required?: boolean
    admin?: {
      description?: string
    }
  }
  path: string
  readOnly?: boolean
}

const extractIDs = (val: unknown): Array<number | string> => {
  if (!Array.isArray(val)) return []
  return val
    .map((item: RelationshipItem) => {
      if (typeof item === 'number' || typeof item === 'string') return item
      if (item && typeof item === 'object' && 'id' in item && item.id != null) return item.id
      return null
    })
    .filter((id): id is number | string => id !== null && id !== undefined)
}

export const FeaturedToursCurationField: React.FC<Props> = ({
  field,
  path = 'wingsGoTourCatalog.featuredTours',
  readOnly = false,
}) => {
  const dndContextId = useId()
  const { data } = useDocumentInfo()
  const { code } = useLocale()
  const locale = code === 'en' ? 'en' : 'vi'
  const liveSite = useFormFields(([fields]) => fields.site?.value)
  const documentSite =
    typeof data?.site === 'object' && data?.site !== null
      ? (data.site as { id: number | string }).id
      : (data?.site as number | string | undefined)

  const siteId = liveSite === undefined ? documentSite : extractIDs([liveSite])[0]
  const resolvedSiteId = useMemo(() => {
    if (liveSite === null || liveSite === '') return undefined
    if (siteId !== undefined && siteId !== null && siteId !== '') return siteId
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search)
      return (
        searchParams.get('site') || searchParams.get('where[site][equals]') || undefined
      )
    }
    return undefined
  }, [siteId, liveSite])

  const { errorMessage, setValue, showError, value } = useField<RelationshipItem[]>({ path })
  const selectedIDs = useMemo(() => extractIDs(value), [value])
  const selectedIDsRef = useRef(selectedIDs)
  selectedIDsRef.current = selectedIDs
  const [inventory, setInventory] = useState<Parameters<typeof mapWingsGoCurationPreview>[0] | null>(null)

  const [toursData, setToursData] = useState<CuratedTourCardData[]>([])
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    if (inventory) setToursData(mapWingsGoCurationPreview({ ...inventory, ids: selectedIDs }))
  }, [selectedIDs, inventory])

  const simulatorTours = useMemo(() => inventory ? resolveWingsGoCurationPreview({
    ...inventory,
    ids: toursData.map((tour) => tour.id),
  }) : [], [inventory, toursData])

  // Configure DnD Sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  // Cache the whole inventory so unsaved selection edits never need a fetch.
  useEffect(() => {
    const controller = new AbortController()
    setLoadError(null)
    setInventory(null)
    if (resolvedSiteId == null || resolvedSiteId === '') {
      setToursData([])
      setLoading(false)
      setLoadError(locale === 'en' ? 'Select a site to load the preview.' : 'Chọn site để tải mô phỏng.')
      return () => controller.abort()
    }

    setLoading(true)
    const loadTourDetails = async () => {
      const read = async (url: string) => {
        const response = await fetch(url, { credentials: 'include', signal: controller.signal })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json()
      }
      const params = (limit: number, depth: number, requestedLocale = locale) => new URLSearchParams({
        'where[site][equals]': String(resolvedSiteId),
        locale: requestedLocale,
        'fallback-locale': 'none',
        limit: String(limit),
        depth: String(depth),
      })
      const readDocs = async (collection: string, query: URLSearchParams) => {
        const result = await read(`/api/${collection}?${query}`)
        if (!Array.isArray(result.docs)) throw new Error('Invalid response')
        if (result.hasNextPage) throw new Error('Preview inventory limit exceeded')
        return result.docs
      }
      try {
        const site = await read(`/api/sites/${encodeURIComponent(resolvedSiteId)}?depth=0&locale=${locale}`)
        if (site.code !== 'wings-go' || String(site.id) !== String(resolvedSiteId)) {
          throw new Error('WingsGo site required')
        }
        const now = new Date()
        const wrappersQuery = params(200, 0)
        wrappersQuery.set('where[_status][equals]', 'published')
        wrappersQuery.set('where[pathname][like]', '/tour/%')
        const wrappers = await readDocs('pages', wrappersQuery) as CurationPreviewWrapper[]
        const productsQuery = params(200, 2)
        productsQuery.set('where[_status][equals]', 'published')
        productsQuery.set('where[wrapperPage][in]', wrappers.map((wrapper) => wrapper.id).join(','))
        productsQuery.set('populate[pages][site]', 'true')
        productsQuery.set('populate[pages][_status]', 'true')
        productsQuery.set('populate[pages][pathname]', 'true')
        const departuresQuery = params(200, 0)
        departuresQuery.set('where[_status][equals]', 'published')
        departuresQuery.set('where[departureDate][greater_than]', now.toISOString())
        const loadedProducts = wrappers.length ? await readDocs('tour-products', productsQuery) as CurationPreviewProduct[] : []
        departuresQuery.set('where[tourProduct][in]', loadedProducts.map((product) => product.id).join(','))
        const departures = loadedProducts.length ? await readDocs('tour-departures', departuresQuery) as CurationPreviewDeparture[] : []
        const products = loadedProducts.map((product) => ({
          ...product,
          wrapperPage: wrappers.find((wrapper) => String(wrapper.id) === String(
            typeof product.wrapperPage === 'object' ? product.wrapperPage?.id : product.wrapperPage,
          )),
        }))
        if (controller.signal.aborted) return
        const loadedInventory: Parameters<typeof mapWingsGoCurationPreview>[0] = {
          departures,
          ids: selectedIDsRef.current,
          locale,
          now,
          products,
          siteID: resolvedSiteId,
        }
        setInventory(loadedInventory)
        setToursData(mapWingsGoCurationPreview(loadedInventory))
      } catch (error) {
        if (controller.signal.aborted) return
        setToursData([])
        setLoadError(`${locale === 'en' ? 'Could not load preview' : 'Không thể tải mô phỏng'}: ${error instanceof Error ? error.message : String(error)}`)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void loadTourDetails()
    return () => controller.abort()
  }, [resolvedSiteId, locale])

  // Update value in Payload form
  const commitNewOrder = useCallback(
    (newOrderTours: CuratedTourCardData[]) => {
      setToursData(
        newOrderTours.map((t, idx) => ({
          ...t,
          slotNumber: idx + 1,
        })),
      )
      setValue(newOrderTours.map((t) => t.id))
    },
    [setValue],
  )

  // Drag End handler
  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event
      if (readOnly || loading || loadError || !over || active.id === over.id) return

      const oldIndex = toursData.findIndex((t) => String(t.id) === String(active.id))
      const newIndex = toursData.findIndex((t) => String(t.id) === String(over.id))

      if (oldIndex !== -1 && newIndex !== -1) {
        const reordered = arrayMove(toursData, oldIndex, newIndex)
        commitNewOrder(reordered)
      }
    },
    [commitNewOrder, toursData, readOnly, loading, loadError],
  )

  // Quick Action: Move Up
  const handleMoveUp = useCallback(
    (index: number) => {
      if (readOnly || loading || loadError || index <= 0) return
      const reordered = arrayMove(toursData, index, index - 1)
      commitNewOrder(reordered)
    },
    [commitNewOrder, toursData, readOnly, loading, loadError],
  )

  // Quick Action: Move Down
  const handleMoveDown = useCallback(
    (index: number) => {
      if (readOnly || loading || loadError || index >= toursData.length - 1) return
      const reordered = arrayMove(toursData, index, index + 1)
      commitNewOrder(reordered)
    },
    [commitNewOrder, toursData, readOnly, loading, loadError],
  )

  // Quick Action: Remove
  const handleRemove = useCallback(
    (id: number | string) => {
      if (readOnly || loading || loadError) return
      const remaining = toursData.filter((t) => String(t.id) !== String(id))
      commitNewOrder(remaining)
    },
    [commitNewOrder, toursData, readOnly, loading, loadError],
  )

  // Add Tour from Picker Modal
  const handleSelectTour = useCallback(
    (tour: TourPickerCandidate) => {
      if (readOnly || loading || loadError || toursData.length >= 6) return
      const newTourCard: CuratedTourCardData = {
        id: tour.id,
        slotNumber: toursData.length + 1,
        title: tour.title,
        slug: tour.slug,
        market: tour.market,
        durationDays: tour.durationDays,
        durationNights: tour.durationNights,
        thumbnailUrl: tour.thumbnailUrl,
        priceFrom: tour.priceFrom,
        currency: tour.currency,
        nextDepartureDate: tour.nextDepartureDate,
        promoLabel: tour.promoLabel,
        isPublished: tour.isPublished,
        hasFutureDeparture: tour.hasFutureDeparture,
        hasWrapperPage: tour.hasWrapperPage,
      }
      commitNewOrder([...toursData, newTourCard])
    },
    [commitNewOrder, toursData, readOnly, loading, loadError],
  )

  // Pre-validation computation
  const validationReport = useMemo(() => {
    const missingDepartures = toursData
      .filter((t) => !t.hasFutureDeparture)
      .map((t) => t.id)
    const missingPromoInHero = toursData
      .slice(0, 3)
      .filter((t) => !t.promoLabel)
      .map((t) => t.id)

    const isFull = toursData.length === 6
    const hasErrors = toursData.some((tour) => !tour.hasFutureDeparture || !tour.isPublished || !tour.hasWrapperPage || tour.previewCard === null)
    const hasWarnings = missingPromoInHero.length > 0 || toursData.some((tour) => tour.warnings?.length)

    return {
      isFull,
      hasErrors,
      hasWarnings,
      missingDepartures,
      missingPromoInHero,
    }
  }, [toursData])

  const heroZoneTours = toursData.slice(0, 3)
  const catalogZoneTours = toursData.slice(3, 6)
  const label = field?.label || 'Tour nổi bật WingsGo'

  return (
    <div className="curation-console" id={`field-${path}`} data-testid="wingsgo-curation-console">
      {/* Payload Field Label */}
      <FieldLabel label={label} path={path} required={field?.required} />

      {/* Top Bar with Stats & Pre-validation Status */}
      <div className="curation-top-bar">
        <div className="curation-header-title">
          <h3>
            <span>🎛️ Bảng Điều Phối Tour Nổi Bật &amp; Live Simulator</span>
          </h3>
          <p>
            Kéo thả để sắp xếp thứ tự hiển thị. Hero chính #1, ô phụ #2–#3; thẻ rộng Tour nổi bật #4–#6.
          </p>
        </div>

        <div className="curation-header-stats">
          <span className={`slot-counter-badge ${toursData.length === 6 ? 'full' : ''}`}>
            {toursData.length} / 6 Slot
          </span>

          {loading || loadError ? (
            <span className="status-pill warning">
              {loadError ? (locale === 'en' ? 'Preview unavailable' : 'Chưa tải được mô phỏng') : (locale === 'en' ? 'Loading…' : 'Đang tải…')}
            </span>
          ) : validationReport.hasErrors ? (
            <span className="status-pill error" title="Có tour thiếu lịch bay tương lai">
              ⛔ Cần kiểm tra lịch bay
            </span>
          ) : validationReport.hasWarnings ? (
            <span className="status-pill warning" title="3 vị trí Hero nên có nhãn ưu đãi">
              ⚠️ Thiếu nhãn Hero
            </span>
          ) : (
            <span className="status-pill valid" title="Đầy đủ điều kiện kinh doanh">
              ✓ Sẵn sàng hiển thị
            </span>
          )}
        </div>
      </div>

      {/* Split Screen Layout */}
      <div className="curation-split-layout">
        {/* LEFT COLUMN: CURATION BOARD */}
        <div className="curation-board-panel">
          <DndContext
            id={dndContextId}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            {/* 1. HERO ZONE (SLOT 1, 2, 3) */}
            <div className="zone-container hero-zone">
              <div className="zone-header">
                <h4>
                  <span>🌟 Khối Ưu đãi hot Hero</span>
                </h4>
                <span className="zone-hint">(Hiển thị 3 Tour nổi bật đầu trang)</span>
              </div>
              <div className="zone-cards">
                <SortableContext
                  items={heroZoneTours.map((t) => String(t.id))}
                  strategy={verticalListSortingStrategy}
                >
                  {heroZoneTours.map((tour, index) => (
                    <TourSortableCard
                      key={tour.id}
                      tour={tour}
                      index={index}
                      onMoveUp={handleMoveUp}
                      onMoveDown={handleMoveDown}
                      onRemove={handleRemove}
                      canMoveUp={index > 0}
                      canMoveDown={index < toursData.length - 1}
                    />
                  ))}
                </SortableContext>

                {heroZoneTours.length < 3 && (
                  <div className="empty-slot-placeholder">
                    + Slot #{heroZoneTours.length + 1} trống trong khối Hero
                  </div>
                )}
              </div>
            </div>

            {/* 2. CATALOG ZONE (SLOT 4, 5, 6) */}
            <div className="zone-container catalog-zone">
              <div className="zone-header">
                <h4>
                  <span>📋 Lưới Catalog tiếp nối</span>
                </h4>
                <span className="zone-hint">(Hiển thị các vị trí kế tiếp trong catalog)</span>
              </div>
              <div className="zone-cards">
                <SortableContext
                  items={catalogZoneTours.map((t) => String(t.id))}
                  strategy={verticalListSortingStrategy}
                >
                  {catalogZoneTours.map((tour, index) => {
                    const actualIndex = index + 3
                    return (
                      <TourSortableCard
                        key={tour.id}
                        tour={tour}
                        index={actualIndex}
                        onMoveUp={handleMoveUp}
                        onMoveDown={handleMoveDown}
                        onRemove={handleRemove}
                        canMoveUp={actualIndex > 0}
                        canMoveDown={actualIndex < toursData.length - 1}
                      />
                    )
                  })}
                </SortableContext>

                {catalogZoneTours.length < 3 && toursData.length >= 3 && (
                  <div className="empty-slot-placeholder">
                    + Slot #{toursData.length + 1} trống trong khối Catalog
                  </div>
                )}
              </div>
            </div>
          </DndContext>

          {/* Add Tour Button */}
          {!readOnly && (
            <button
              type="button"
              className="btn-add-tour"
              disabled={loading || Boolean(loadError) || selectedIDs.length >= 6}
              onClick={() => setIsPickerOpen(true)}
              data-testid="btn-add-curated-tour"
            >
              {toursData.length >= 6
                ? '✓ Đã đạt tối đa 6 tour nổi bật'
                : `+ Thêm tour vào danh sách nổi bật (${6 - toursData.length} slot còn lại)`}
            </button>
          )}

          <p style={{ margin: '0.25rem 0 0', color: 'var(--theme-elevation-600)', fontSize: '0.8rem' }}>
            {field?.admin?.description ||
              'Mỗi tour phải là sản phẩm WingsGo đã publish, có wrapper page cùng site và có ít nhất 1 đợt khởi hành tương lai.'}
          </p>

          <FieldError message={errorMessage} path={path} showError={showError} />
          {toursData.some((tour) => tour.warnings?.length) ? (
            <ul className="curation-board-warnings">
              {toursData.flatMap((tour) => (tour.warnings || []).map((warning) => (
                <li key={`${tour.id}-${warning}`}>{tour.title}: {warning}</li>
              )))}
            </ul>
          ) : null}
        </div>

        {/* RIGHT COLUMN: LIVE SIMULATOR */}
        <div className="curation-simulator-col">
          <LiveSimulatorPreview tours={simulatorTours} locale={locale} loading={loading} error={loadError} />
        </div>
      </div>

      {/* Tour Picker Modal */}
      <TourPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onSelectTour={handleSelectTour}
        selectedIds={selectedIDs}
        siteId={resolvedSiteId}
      />
    </div>
  )
}

export default FeaturedToursCurationField
