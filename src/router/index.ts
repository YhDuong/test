import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/BatchListView.vue'),
      meta: { titleKey: 'nav.batches' },
    },
    {
      path: '/new',
      name: 'step1',
      component: () => import('@/views/Step1View.vue'),
      meta: { titleKey: 'nav.newBatch' },
    },
    {
      path: '/upload/:batchId',
      name: 'step2',
      component: () => import('@/views/Step2View.vue'),
      meta: { titleKey: 'steps.step2' },
    },
    {
      path: '/process/:batchId',
      name: 'step3',
      component: () => import('@/views/Step3View.vue'),
      meta: { titleKey: 'steps.step3' },
    },
    {
      path: '/review/:batchId',
      name: 'review',
      component: () => import('@/views/ResultView.vue'),
      meta: { titleKey: 'steps.step4' },
    },
    {
      path: '/qa',
      name: 'qa',
      component: () => import('@/views/QAView.vue'),
      meta: { titleKey: 'nav.qa' },
    },
    {
      path: '/batches',
      redirect: '/',
    },
  ],
})

export default router
