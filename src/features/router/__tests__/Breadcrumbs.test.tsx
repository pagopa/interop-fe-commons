import React from 'react'
import { generateTestingRoutes, renderRoutes } from './common.mocks'
import { createMemoryHistory } from 'history'
import userEvent from '@testing-library/user-event'
import { expectTypeOf } from 'vitest'

const {
  routes,
  reactRouterDOMRoutes,
  components: { Breadcrumbs },
} = generateTestingRoutes()

const {
  reactRouterDOMRoutes: reactRouterDOMLocalizedRoutes,
  components: { Breadcrumbs: LocalizedBreadcrumbs },
} = generateTestingRoutes({ languages: ['it', 'en'] })

const routeLabels = {
  HOME: 'home',
  PAGE_1: 'page-1',
  PAGE_2: 'page-2',
  DYNAMIC_PAGE_1: 'dynamic-page-1',
  DYNAMIC_PAGE_2: 'dynamic-page-2',
  REDIRECT_1: 'redirect-1',
  REDIRECT_2: 'redirect-2',
} as const

const renderBreadcrumb = (startingRoute = '/page-1/test-id') => {
  const history = createMemoryHistory()
  history.push(startingRoute)
  const screen = renderRoutes(
    <Breadcrumbs routeLabels={routeLabels} />,
    reactRouterDOMRoutes,
    history
  )
  return { ...screen, history }
}

const renderLocalizedBreadcrumb = (startingRoute = '/it/page-1/test-id') => {
  const history = createMemoryHistory()
  history.push(startingRoute)
  const screen = renderRoutes(
    <LocalizedBreadcrumbs routeLabels={routeLabels} />,
    reactRouterDOMLocalizedRoutes,
    history
  )
  return { ...screen, history }
}

describe('Breadcrumbs', () => {
  it('should have aria-current="page" on the last breadcrumb item only', () => {
    const { container } = renderBreadcrumb()

    // Should have exactly one element with aria-current="page"
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1)

    // It should contain the last label "dynamic-page-1"
    const lastItemWithAriaCurrent = container.querySelector('[aria-current="page"]')
    expect(lastItemWithAriaCurrent).toHaveTextContent('dynamic-page-1')
  })

  it('should not have aria-current="page" on the first breadcrumb item (root)', () => {
    const { getByText } = renderBreadcrumb()

    // Find the first breadcrumb item (home)
    const homeSpan = getByText('home')

    // It should be a span without aria-current
    expect(homeSpan.tagName).toBe('SPAN')
    expect(homeSpan).not.toHaveAttribute('aria-current')
  })

  it('should match the snapshot', () => {
    const { baseElement } = renderBreadcrumb()
    expect(baseElement).toMatchSnapshot()
  })

  it('should match the snapshot (localized)', () => {
    const history = createMemoryHistory()
    history.push('/page-1/test-id')
    const { baseElement } = renderLocalizedBreadcrumb()
    expect(baseElement).toMatchSnapshot()
  })

  it('should navigate to the correct route when clicking on a breadcrumb link', async () => {
    const { getByRole, queryByRole, history } = renderBreadcrumb()
    const page1Link = getByRole('link', { name: 'page-1' })
    expect(queryByRole('link', { name: 'dynamic-page-1' })).not.toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(page1Link)
    expect(history.location.pathname).toEqual('/page-1')
  })

  it('should navigate to the correct route when clicking on a breadcrumb link (localized)', async () => {
    const { getByRole, queryByRole, history } = renderLocalizedBreadcrumb()
    const page1Link = getByRole('link', { name: 'page-1' })
    expect(queryByRole('link', { name: 'dynamic-page-1' })).not.toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(page1Link)
    expect(history.location.pathname).toEqual('/it/page-1')
  })

  it('should have the correct routeLabels type', () => {
    type RouteLabels = Parameters<typeof Breadcrumbs>['0']['routeLabels']

    expectTypeOf<RouteLabels>().toMatchTypeOf<{ [K in keyof typeof routes]: string | false }>()
  })

  it('should restore query params from the configured state key only on the parent link', async () => {
    const history = createMemoryHistory({
      initialEntries: [
        {
          pathname: '/page-1/test-id',
          state: { listQuery: { page: '2', search: 'test value' } },
        },
      ],
    })
    const { getByRole, getByText } = renderRoutes(
      <Breadcrumbs routeLabels={routeLabels} parentQueryParamsStateKey="listQuery" />,
      reactRouterDOMRoutes,
      history
    )

    // Home should be a non-clickable span
    expect(getByText('home')).toBeInTheDocument()
    await userEvent.setup().click(getByRole('link', { name: 'page-1' }))

    expect(history.location.pathname).toBe('/page-1')
    expect(new URLSearchParams(history.location.search).get('page')).toBe('2')
    expect(new URLSearchParams(history.location.search).get('search')).toBe('test value')
  })
})
