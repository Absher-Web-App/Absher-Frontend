import { useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useSession } from '../../app/providers/session'
import { getSession } from '../../features/auth/session'
import { Categories } from '../../features/categories/components/Categories'
import { useCategories } from '../../features/categories/categories.queries'
import { createPostSchema } from '../../features/client/posts/createPost.schema'
import { createPost } from '../../features/client/posts/posts.api'
import { LocationFields } from '../../shared/map/LocationFields'
import { queryKeys } from '../../shared/lib/queryKeys'

export function CreatePostPage() {
  const session = useSession()
  const categories = useCategories()
  const navigate = useNavigate()
  const cache = useQueryClient()
  const busy = useRef(false)
  const [pending, setPending] = useState(false)
  const [locating, setLocating] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [timing, setTiming] = useState('asap')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current || locating || session.status !== 'authenticated') return
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    const parsed = createPostSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(parsed.error.issues.map(issue => issue.message))
      const field = form.elements.namedItem(String(parsed.error.issues[0].path[0]))
      if (field instanceof HTMLElement) field.focus()
      return
    }
    const category = categories.data?.find(item => item.id === parsed.data.categoryId)
    if (!category) {
      setErrors(['Choose an available category.'])
      return
    }
    busy.current = true
    setPending(true)
    setErrors([])
    try {
      const { id } = await createPost(parsed.data)
      const current = getSession()
      if (current.status !== 'authenticated' || current.user.id !== session.user.id) return
      void cache.invalidateQueries({ queryKey: queryKeys.clientPosts(current.user.id) })
      if (form.isConnected) navigate('/client/posts/' + encodeURIComponent(id), { state: { published: true } })
    } catch {
      setErrors(['Publication could not be confirmed. Your entries are still here.'])
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  return (
    <>
      <h1>Create Post</h1>
      <form onSubmit={submit}>
        <fieldset disabled={pending}>
          <legend>Service request</legend>
          <Categories asPicker />
          <p><label>Description (optional) <textarea name="description" /></label></p>
          <LocationFields locating={locating} onLocatingChange={setLocating} />
          <p><label>Maximum price <input name="max_price" inputMode="decimal" required /></label></p>
          <p><label>Timing <select name="timing_type" value={timing} onChange={event => setTiming(event.target.value)}>
            <option value="asap">ASAP</option><option value="scheduled">Scheduled</option>
          </select></label></p>
          <p><label>{timing === 'asap' ? 'Offer expiry' : 'Scheduled time'} (local time){' '}
            <input key={timing} type="datetime-local" name="localTime" required />
          </label></p>
          {errors.length > 0 && <ul role="alert">{errors.map(message => <li key={message}>{message}</li>)}</ul>}
          <button disabled={locating || !categories.data?.length}>{pending ? 'Publishing…' : 'Publish post'}</button>
        </fieldset>
      </form>
    </>
  )
}
