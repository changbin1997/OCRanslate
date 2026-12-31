<template>
  <aside>
    <div class="link-box py-2" role="list">
      <router-link :to="{name: 'ocrPage'}" class="mb-2" role="listitem" v-bind:class="{'link-active': $route.name === 'ocrPage'}" title="OCR文字识别" aria-label="OCR文字识别">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="24" height="24" fill="currentColor"><path d="M48 64h112v48H96v64H48V64zm304 0h112v112h-48v-64h-64V64zM48 336h48v64h64v48H48V336zm368 64v-64h48v112H352v-48h64z"/><rect x="32" y="240" width="448" height="32" rx="16"/><path d="M256 112l-76 208h44l15-44h34l15 44h44l-76-208zm0 62l19 58h-38l19-58z"/></svg>
      </router-link>
      <router-link :to="{name: 'translationPage'}" class="mb-2" role="listitem" v-bind:class="{'link-active': $route.name === 'translationPage'}" title="翻译" aria-label="翻译">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="deitranslate"><path id="stroke1" d="M13 14H17M17 14H21M17 14V12.5M20 14C20 17.866 16.866 21 13 21M14.6736 17C15.7971 19.3649 18.2076 21 21 21M9 7.5V5C9 3.89543 8.10457 3 7 3H5C3.89543 3 3 3.89543 3 5V7.5M9 7.5V10M9 7.5H3M3 10V7.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M13 4.5H18C19.1046 4.5 20 5.39543 20 6.5V8M5 14V19C5 20.1046 5.89543 21 7 21H8.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
      </router-link>
      <router-link :to="{name: 'subtitlePage'}" class="mb-2" role="listitem" v-bind:class="{'link-active': $route.name === 'subtitlePage'}" title="字幕翻译" aria-label="字幕翻译">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="cwusubtitle"><path id="fill1" d="M22 4L22 20L2 20L2 4L14 4L18 4L22 4Z" fill="transparent" mask="url(#t-icon-subtitle-overlap-fill1)"/><path id="stroke1" d="M22 4V20L2 20L2 4L22 4Z" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M10 15H7C6.44772 15 6 14.5523 6 14V10C6 9.44772 6.44772 9 7 9H10M18 15H15C14.4477 15 14 14.5523 14 14V10C14 9.44772 14.4477 9 15 9H18" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
      </router-link>
      <router-link class="mb-2" :to="{name: 'favoritesPage'}" role="listitem" v-bind:class="{'link-active': $route.name === 'favoritesPage'}" title="翻译收藏" aria-label="翻译收藏">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="cwastar-1"><path id="fill1" d="M12 3L15.2292 8.52274L21.5 9.87539L17.225 14.6413L17.8713 21L12 18.4227L6.12868 21L6.775 14.6413L2.5 9.87539L8.77077 8.52274L12 3Z" fill="transparent" mask="url(#t-icon-star-1-overlap-fill1)"/><path id="stroke1" d="M12 3L15.2292 8.52274L21.5 9.87539L17.225 14.6413L17.8713 21L12 18.4227L6.12868 21L6.775 14.6413L2.5 9.87539L8.77077 8.52274L12 3Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
      </router-link>
      <router-link class="mb-2" :to="{name: 'historyPage'}" role="listitem" v-bind:class="{'link-active': $route.name === 'historyPage'}" title="统计和历史记录" aria-label="统计和历史记录">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="brqhistory"><path id="stroke1" d="M2.552 13C3.0517 17.7767 7.09104 21.5 12 21.5C17.2467 21.5 21.5 17.2467 21.5 12C21.5 6.7533 17.2467 2.5 12 2.5C10.3719 2.5 8.8394 2.90957 7.5 3.63131C5.69871 4.60193 4.24661 6.13714 3.38065 8M12 7V12L14.5 14.5M2.5 3.5V8.5H7.5" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
      </router-link>
      <router-link :to="{name: 'optionsPage'}" class="mb-2" role="listitem" v-bind:class="{'link-active': $route.name === 'optionsPage' || $route.name === 'tessdataPage'}" title="设置" aria-label="设置">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="ctasetting"><path id="fill1" fill-rule="evenodd" clip-rule="evenodd" d="M20.6604 7L12.0001 2L3.33984 7V17L12.0001 22L20.6604 17V7ZM12 16C14.2091 16 16 14.2091 16 12C16 9.79086 14.2091 8 12 8C9.79086 8 8 9.79086 8 12C8 14.2091 9.79086 16 12 16Z" fill="transparent" mask="url(#t-icon-setting-overlap-fill1)"/><path id="fill2" d="M16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12Z" fill="transparent" mask="url(#t-icon-setting-overlap-fill2)"/><path id="stroke1" d="M12.0001 2L20.6604 7V17L12.0001 22L3.33984 17V7L12.0001 2Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
      </router-link>
      <router-link :to="{name: 'aboutPage'}" role="listitem" v-bind:class="{'link-active': $route.name === 'aboutPage'}" title="关于" aria-label="关于">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="btninfo-circle"><path id="fill1" d="M2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12Z" fill="transparent" mask="url(#t-icon-info-circle-overlap-fill1)"/><path id="stroke1" d="M2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/><path id="stroke2" d="M12 16.5L12 11M12 7.5L11.9961 7.5L11.9961 7.49609L12 7.49609L12 7.5Z" stroke-linecap="square" stroke-width="2" stroke="currentColor"/></g></svg>
      </router-link>
    </div>
  </aside>
</template>

<script>
export default {
  name: 'sideBar',
}
</script>

<style scoped>
aside {
  width: 50px;
  height: 100%;
  background: #F9F9F9;
  border-right: 1px solid #EEEEEE;
  display: flex;
  flex: none;
  -webkit-user-select: none;
  user-select: none;
}
aside .link-box {
  width: 50px ;
}
aside .link-box a {
  width: 50px;
  display: flex;
  justify-content: center;
  text-decoration: none;
  color: #636D7E;
  outline: none;
  transition: 0.3s;
  padding: 8px 0;
}
aside .link-box a:focus {
  color: #2780E3;
}
aside .link-box a:hover {
  color: #2780E3;
}
aside .link-box a svg {
  display: block;
  width: 25px;
  height: 25px;
}
/*侧边栏链接的选中状态*/
.link-active {
  color: #2780E3 !important;
}
</style>
