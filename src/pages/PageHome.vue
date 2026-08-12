<template>
  <q-page class="relative-position">
    <q-scroll-area class="absolute full-width full-height">
      <div class="q-py-lg q-px-md row items-end q-col-gutter-md">
        <div class="col">
          <q-input
            v-model="newQweetContent"
            class="new-qweet"
            placeholder="What's happening?"
            maxlength="280"
            bottom-slots
            counter
            autogrow
          >
            <template v-slot:before>
              <q-avatar size="xl">
                <img src="https://s.gravatar.com/avatar/ce7f3697e231df38b3ca6065848520da?s=80">
              </q-avatar>
            </template>
          </q-input>
        </div>
        <div class="col col-shrink">
          <q-btn
            @click="addNewQweet"
            :disable="!newQweetContent"
            class="q-mb-lg"
            color="primary"
            label="Qweet"
            rounded
            unelevated
            no-caps
          />
        </div>
      </div>

      <q-separator
        class="divider"
        color="grey-2"
        size="10px"
      />

      <q-list separator>
        <transition-group
          appear
          enter-active-class="animated fadeIn slow"
          leave-active-class="animated fadeOut slow"
        >
          <q-item
            v-for="qweet in qweets"
            :key="qweet.id"
            class="qweet q-py-md"
          >
            <q-item-section avatar top>
              <q-avatar size="xl">
                <img src="https://s.gravatar.com/avatar/ce7f3697e231df38b3ca6065848520da?s=80">
              </q-avatar>
            </q-item-section>

            <q-item-section>
              <q-item-label class="text-subtitle1">
                <strong>Danny Connell</strong>
                <span class="text-grey-7">
                  @danny__connell 
                  <br class="lt-md">&bull; {{ relativeDate(qweet.date) }}
                </span>
              </q-item-label>
              <q-item-label class="qweet-content text-body1">{{ qweet.content }}</q-item-label>
              <div class="qweet-icons row justify-between q-mt-sm">
                <q-btn
                  color="grey"
                  icon="far fa-comment"
                  size="sm"
                  flat
                  round
                />
                <q-btn
                  color="grey"
                  icon="fas fa-retweet"
                  size="sm"
                  flat
                  round
                />
                <q-btn
                  @click="toggleLiked(qweet)"
                  :color="qweet.liked ? 'pink' : 'grey'"
                  :icon="qweet.liked ? 'fas fa-heart' : 'far fa-heart'"
                  size="sm"
                  flat
                  round
                />
                <q-btn
                  @click="deleteQweet(qweet)"
                  color="grey"
                  icon="fas fa-trash"
                  size="sm"
                  flat
                  round
                />
              </div>
            </q-item-section>
          </q-item>
        </transition-group>
      </q-list>
    </q-scroll-area>
  </q-page>
</template>

<script>
import { db } from 'src/boot/firebase'
import {
  collection, addDoc, deleteDoc, updateDoc,
  doc, query, orderBy, onSnapshot
} from 'firebase/firestore'
import { formatDistance } from 'date-fns'

export default {
  name: 'PageHome',
  data() {
    return {
      newQweetContent: '',
      qweets: [],
      unsubscribe: null
    }
  },
  methods: {
    async addNewQweet() {
      const newQweet = {
        content: this.newQweetContent,
        date: Date.now(),
        liked: false
      }
      try {
        const docRef = await addDoc(collection(db, 'qweets'), newQweet)
        console.log('Document written with ID: ', docRef.id)
      } catch (error) {
        console.error('Error adding document: ', error)
      }
      this.newQweetContent = ''
    },
    async deleteQweet(qweet) {
      try {
        await deleteDoc(doc(db, 'qweets', qweet.id))
        console.log('Document successfully deleted!')
      } catch (error) {
        console.error('Error removing document: ', error)
      }
    },
    async toggleLiked(qweet) {
      try {
        await updateDoc(doc(db, 'qweets', qweet.id), {
          liked: !qweet.liked
        })
        console.log('Document successfully updated!')
      } catch (error) {
        console.error('Error updating document: ', error)
      }
    },
    relativeDate(value) {
      return formatDistance(value, new Date(), { addSuffix: true })
    }
  },
  mounted() {
    const q = query(collection(db, 'qweets'), orderBy('date', 'desc'))
    this.unsubscribe = onSnapshot(q, snapshot => {
      snapshot.docChanges().forEach(change => {
        const qweetChange = { ...change.doc.data(), id: change.doc.id }
        if (change.type === 'added') {
          console.log('New qweet: ', qweetChange)
          this.qweets.unshift(qweetChange)
        }
        if (change.type === 'modified') {
          console.log('Modified qweet: ', qweetChange)
          const index = this.qweets.findIndex(qweet => qweet.id === qweetChange.id)
          if (index !== -1) Object.assign(this.qweets[index], qweetChange)
        }
        if (change.type === 'removed') {
          console.log('Removed qweet: ', qweetChange)
          const index = this.qweets.findIndex(qweet => qweet.id === qweetChange.id)
          if (index !== -1) this.qweets.splice(index, 1)
        }
      })
    })
  },
  beforeUnmount() {
    if (this.unsubscribe) this.unsubscribe()
  }
}
</script>

<style lang="sass">
.new-qweet
  textarea
    font-size: 19px
    line-height: 1.4 !important
.divider
  border-top: 1px solid
  border-bottom: 1px solid
  border-color: $grey-4
.qweet:not(:first-child)
  border-top: 1px solid rgba(0, 0, 0, 0.12)
.qweet-content
  white-space: pre-line
.qweet-icons
  margin-left: -5px
</style>
