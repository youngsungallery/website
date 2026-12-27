<template>
  <section class="manager">
    <div class="admin-shell">
      <aside class="sidebar" aria-label="관리 메뉴">
        <p class="nav-caption">운영 관리</p>
        <button :class="{selected:view==='dashboard'}" :disabled="!!editing" @click="view='dashboard'">대시보드</button>
        <button v-for="k in kinds" :key="k" :class="{selected:view==='records'&&active===k}" :disabled="busy||!!editing" @click="selectKind(k)">{{labels[k]}} 관리</button>
        <button :class="{selected:view==='online'}" :disabled="!!editing" @click="view='online'">온라인 전시</button>
        <p class="nav-caption">데이터 관리</p>
        <button :class="{selected:view==='images'}" :disabled="!!editing" @click="view='images'">이미지 DB</button>
        <button :class="{selected:view==='데이터 관리'}" :disabled="!!editing" @click="view='데이터 관리'">데이터 관리</button>
    <section class="status-bar" aria-label="운영 상태">
      <div class="status-info">
        <div class="status-items">
          <span class="health"><i :class="{ok:apiStatus==='인증 완료'}"></i>API {{apiStatus}}</span>
          <span class="health"><i :class="{ok:dbStatus?.initialized&&!dbMessage}"></i>{{dbMessage?'D1 확인 실패':dbStatus?.initialized?'D1 연결 완료':'D1 상태 확인 중'}}</span>
          <span class="pending" :class="{waiting:dbStatus?.pendingChanges>0}">미반영 {{dbStatus?.pendingChanges??'—'}}건</span>
        </div>
        <p class="status-message" :class="{error:isError}" role="status">{{message}}</p>
      </div>
      <div class="status-actions">
        <button :disabled="dbBusy" @click="checkApi();refreshDb()">상태 확인</button>
        <button class="primary" :disabled="busy||!!editing" @click="reload"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></svg>{{busy?'불러오는 중':'자료 새로고침'}}</button>
        <button v-if="!cloudMode" :disabled="busy||!!editing||!canExport" @click="download">ZIP 내보내기</button>
      </div>
    </section>
      </aside>
      <main class="workspace">
        <section v-if="view==='dashboard'" class="dashboard">
          <div class="workspace-heading"><span class="eyebrow">OVERVIEW</span><h2>대시보드</h2><p class="muted">전시와 작품, 갤러리 운영 현황을 한눈에.</p></div>
          <div class="summary-grid">
            <button v-for="k in kinds" :key="k" class="summary-card" :disabled="busy" @click="selectKind(k)">
              <span>{{labels[k]}} 등록 자료</span><strong>{{state.ready?counts[k].registered:'—'}}</strong>
              <small v-if="cloudMode">등록 자료 · D1</small><small v-else>신규 {{counts[k].new}} · 수정 {{counts[k].modified}} · 삭제 {{counts[k].deleted}} · 충돌 {{counts[k].conflict}}</small>
            </button>
            <button class="summary-card" @click="view='images'"><span>이미지 자료</span><strong>{{imageLoaded?imageRows.length:"—"}}</strong><small>GitHub 이미지 저장소</small></button>
          </div>
          <section class="panel dashboard-panel"><h2>전시 및 특강 일정</h2>
            <div v-for="k in ['exhibitions','lectures']" :key="k" class="schedule-group">
              <h3>{{labels[k]}}</h3>
              <div v-for="row in recentSchedule(k)" :key="row.id" class="schedule-row"><strong>{{row.item.title||'(제목 없음)'}}</strong><span>{{kstDate(row.item.startDate||row.item.dateTime,k==='lectures')}}</span></div>
              <p v-if="!recentSchedule(k).length" class="muted">표시할 자료가 없습니다.</p>
            </div>
          </section>
          <section class="panel dashboard-panel"><h2>이미지 DB 자료실</h2><p class="muted">GitHub IMG_DB · 이미지 검색 및 조회</p><button @click="view='images'">자료실 열기</button></section>
        </section>
        <section v-else-if="view==='online'"><OnlineRecommendations :works="onlineWorks"/><OnlineExhibitionForm :works="onlineWorks" :exhibitions="onlineExhibitions"/></section>
        <section v-else-if="view==='images'||view==='데이터 관리'" class="panel dashboard-panel">
          <div class="toolbar image-toolbar"><h2>{{view==='images'?'이미지 DB 자료실':'이미지 관리'}}</h2><button :disabled="imageBusy" @click="loadImages">{{imageBusy?'불러오는 중':'목록 새로고침'}}</button></div>
          
          <template v-if="view==='데이터 관리'"><form class="image-upload" @submit.prevent="uploadImage">
            <div class="upload-preview"><img v-if="uploadPreview" :src="uploadPreview" alt="등록할 이미지 미리보기" @load="previewLoaded" @error="previewSize=''"/><span v-else>이미지 미리보기</span></div><div class="upload-fields"><strong>이미지 등록</strong><p class="muted">등록 즉시 IMG_DB에 커밋 · 최대 8MB</p>
            <select v-model="uploadCategory" :disabled="uploadBusy" aria-label="등록 분류" @change="resetUpload"><option value="art">작품 이미지</option><option value="exh_main">일반 전시 포스터</option><option value="spc">특강 포스터</option></select><label v-if="uploadCategory!=='art'">{{uploadCategory==="spc"?"특강 날짜":"전시 시작일"}} <input type="date" v-model="uploadDate" required :disabled="uploadBusy"/></label>
            <input ref="uploadInput" type="file" accept=".png,.jpg,.jpeg,.webp" :disabled="uploadBusy" @change="selectUpload" aria-label="등록할 이미지"/>
            <div v-if="uploadFile" class="preview-meta"><strong>{{uploadFile.name}}</strong><small>{{(uploadFile.size/1024/1024).toFixed(2)}} MB <template v-if="previewSize"> · {{previewSize}}</template></small></div><button class="primary" type="submit" :disabled="uploadBusy||imageBusy||!uploadFile">{{uploadBusy?'등록 및 커밋 중…':'이미지 등록'}}</button>
            <p class="muted upload-hint">{{uploadCategory==='art'?'YS 다음 번호 자동 부여':uploadDate?uploadCategory+'_'+uploadDate.replace(/-/g,'_')+'.png':'날짜를 선택해 주세요'}}</p>
            <p v-if="uploadMessage" :class="{'upload-error':uploadError}" class="upload-hint" role="status">{{uploadMessage}}</p>
          </div></form></template><p class="muted">GitHub IMG_DB · 영선갤러리 이미지 {{imageLoaded?imageFiltered.length+'건':''}}</p>
          <div class="filters image-filters"><div class="image-category-menu" role="group" aria-label="이미지 분류"><button v-for="(label,key) in imageCategories" :key="key" type="button" :class="{selected:imageCategory===key}" :aria-pressed="imageCategory===key" @click="imageCategory=key">{{label}}</button></div><input v-model="imageQuery" type="search" placeholder="파일명 또는 폴더 검색" aria-label="이미지 검색"/></div>
          <p v-if="imageError" class="notice error" role="alert">{{imageError}}</p>
          <p v-if="imageBusy" class="muted">이미지 목록을 불러오는 중…</p>
          <div class="image-grid"><article v-for="img in imageVisible" :key="img.path" class="image-card"><a :href="img.url" target="_blank" rel="noopener noreferrer"><img :src="img.url" :alt="img.name" loading="lazy" referrerpolicy="no-referrer"/></a><small>{{imageCategories[img.category]}}</small><strong :title="img.path">{{img.name}}</strong><button v-if="view==='데이터 관리'" @click="copyImage(img)">파일명 복사</button><div v-if="view==='데이터 관리'&&img.path.split('/').length===3&&img.name.endsWith('.png')" class="image-actions"><label v-if="img.category!=='art'" class="image-replace">교체<input type="file" accept=".png,.jpg,.jpeg,.webp" :disabled="uploadBusy||imageBusy" @change="replaceImage(img,$event)"/></label><button :disabled="uploadBusy||imageBusy||workImageLocked(img)" @click="deleteImage(img)">삭제</button></div></article></div>
          <p v-if="imageLoaded&&!imageFiltered.length" class="empty">검색 결과가 없습니다.</p>
          <p v-if="imageCopyMessage" class="muted" role="status">{{imageCopyMessage}}</p>
          <div v-if="imageLoaded" class="pager"><button :disabled="imagePage<=1" @click="imagePage--">이전</button><span>{{imagePage}} / {{imagePages}} · {{imageFiltered.length}}건</span><button :disabled="imagePage>=imagePages" @click="imagePage++">다음</button></div>
        <template v-if="view==='데이터 관리'"><details class="system-panel"><summary>데이터베이스 및 동기화 관리</summary><p class="muted">Cloudflare API · {{apiStatus}} <button @click="checkApi">재확인</button></p><div class="actions"><button :disabled="dbBusy" @click="refreshDb">상태 확인</button><button :disabled="dbBusy||!dbStatus||dbStatus.initialized" @click="importDb">GitHub 최초 자료 이전</button><button :disabled="busy||!!editing" @click="reload">최신 자료 불러오기</button><button :disabled="busy||!!editing||!canExport" @click="download">변경 자료 내보내기</button></div><p v-if="dbStatus">전시 {{dbStatus.counts.exhibitions}}건 / 특강 {{dbStatus.counts.lectures}}건 / 작품 {{dbStatus.counts.works}}건 · 미반영 변경 {{dbStatus.pendingChanges}}건</p><p v-if="dbMessage" role="status">{{dbMessage}}</p></details></template></section>
        <section v-else-if="view!=='records'" class="panel dashboard-panel">
          <h2>{{view==='images'?'이미지 DB 자료실':view}}</h2>
          <template v-if="view==='데이터 관리'">    <p class="muted" role="status">Cloudflare API · {{apiStatus}} <button @click="checkApi">재확인</button></p>
    <section class="panel system-panel" aria-label="클라우드 데이터베이스">
      <div class="toolbar"><h2>D1 데이터베이스</h2><div class="actions">
        <button :disabled="dbBusy" @click="refreshDb">상태 확인</button>
        <button class="primary" :disabled="dbBusy||!dbStatus||dbStatus.initialized" @click="importDb">GitHub 최초 자료 이전</button>
      </div></div>
      <p v-if="dbStatus">{{dbStatus.initialized?'초기화 완료':'초기화 대기'}} · 전시 {{dbStatus.counts.exhibitions}}건 / 특강 {{dbStatus.counts.lectures}}건 / 작품 {{dbStatus.counts.works}}건 · 미반영 변경 {{dbStatus.pendingChanges}}건</p>
      <p v-if="dbMessage" role="status">{{dbMessage}}</p>
      <p class="muted">{{cloudMode?"D1 공동 저장 모드 · 매일 자정 GitHub 자동 동기화":localDrafts?"기존 PC 미반영 자료 보호 모드 · ZIP 내보내기 후 별도 이전 필요":"기존 PC 자료 확인 중"}}</p>
    </section>
<p class="muted">원본 조회 및 변경 자료 관리</p><div class="actions"><button :disabled="busy||!!editing" @click="reload">최신 자료 불러오기</button><button :disabled="busy||!!editing||!canExport" @click="download">변경 자료 내보내기</button></div></template>
          <p v-else class="muted">{{view==='images'?'GitHub IMG_DB 목록 연동 준비 중입니다.':'추가 개발 예정입니다.'}}</p>
        </section>
    <section v-if="view==='records'" class="panel">
      <div class="toolbar">
        <h2>{{ labels[active] }} 관리</h2>
        <div class="filters">
          <input v-model="query" type="search" aria-label="자료 검색" placeholder="제목, 작가, 파일명 검색"/>
          <select v-model="filter" aria-label="변경 상태">
            <option value="all">전체 상태</option>
            <option v-for="(name,key) in statuses" :key="key" :value="key">{{name}}</option>
          </select>
          <button v-if="active!=='works'" class="primary" :disabled="!state.ready||busy||!storageOK" @click="openEditor()">+ 신규 등록</button>
        </div>
      </div>
      <div class="tablewrap" :class="{'works-table':active==='works'}">
        <table>
          <thead v-if="active==='works'"><tr><th>이미지</th><th>코드</th><th>작품명</th><th>작가</th><th>기법</th><th>크기</th><th>크기 (추가)</th><th>제작년도</th><th>구입가</th><th>판매가</th><th>소장자</th><th>세트</th><th>입고일</th><th>관리</th></tr></thead>
<tbody v-if="active==='works'"><tr v-for="row in visibleRows" :key="row.id"><td><img v-if="imageOf(active,row.item)" class="thumb" :src="imageOf(active,row.item)" alt="" loading="lazy" referrerpolicy="no-referrer"/></td><td>{{row.item.code??''}}</td><td>{{row.item.title??''}}</td><td>{{row.item.artist??''}}</td><td>{{row.item.medium??''}}</td><td>{{row.item.size??''}}</td><td>{{row.item.sizeExtra??''}}</td><td>{{row.item.year??''}}</td><td class="work-price">{{typeof row.item.purchasePrice==='number'?row.item.purchasePrice.toLocaleString('ko-KR'):(row.item.purchasePrice??'')}}</td><td class="work-price">{{typeof row.item.salePrice==='number'?row.item.salePrice.toLocaleString('ko-KR'):(row.item.salePrice??'')}}</td><td>{{!workHasData(row.item)?'영선갤러리':(row.item.owner??'')}}</td><td>{{row.item.set??''}}</td><td>{{row.item.receivedDate??''}}</td><td><button :disabled="busy||!storageOK" @click="openEditor(row)">보기 / 수정</button></td></tr><tr v-if="!visibleRows.length"><td colspan="14" class="empty">표시할 자료가 없습니다.</td></tr></tbody>
<thead v-if="active!=='works'"><tr><th>이미지</th><th>자료명</th><th>일정 / 정보</th><th>상태</th><th>관리</th></tr></thead>
          <tbody v-if="active!=='works'">
            <tr v-for="row in visibleRows" :key="row.id">
              <td><img v-if="imageOf(active,row.item)" class="thumb" :src="imageOf(active,row.item)" alt="" loading="lazy" referrerpolicy="no-referrer"/><span v-else class="muted">—</span></td>
              <td><strong>{{row.item.title||'(제목 없음)'}}</strong><br/><span class="muted">{{row.item.artistName||row.item.instructor||row.item.artist||fileName(row.item)}}</span></td>
              <td>{{detail(row.item)}}</td>
              <td><span class="status" :class="row.status">{{statuses[row.status]}}</span></td>
              <td><button :disabled="busy||!storageOK" @click="openEditor(row)">{{row.status==='conflict'?'충돌 확인':'보기 / 수정'}}</button></td>
            </tr>
            <tr v-if="!visibleRows.length"><td colspan="5" class="empty">{{state.ready?'표시할 자료가 없습니다.':'원본을 불러와 주세요.'}}</td></tr>
          </tbody>
        </table>
      </div>
      <div class="pager"><button :disabled="page<=1" @click="page--">이전</button><span>{{page}} / {{pages}} · {{filtered.length}}건</span><button :disabled="page>=pages" @click="page++">다음</button></div>
    </section>
    <p v-if="!cloudMode" class="muted bottom">내보내기 ZIP을 풀어 GitHub의 public/data 폴더에 함께 업로드해 주세요. 전시·특강은 기존 exhibitions.json 형식을 유지합니다. 내보내기 후에도 변경 상태는 GitHub 반영을 확인할 때까지 유지됩니다.</p>
    <p v-if="view==='records'&&active==='works'&&state.ready&&state.worksEnvelope===null" class="muted">작품 원본 파일 없음: 이미지 저장소에 있는 작품 파일명으로 신규 자료를 등록할 수 있습니다.</p>
      </main>
    </div>
    <Teleport to="body">
      <div v-if="editing" class="ys-editor-overlay" @keydown.esc="!busy&&closeEditor()">
        <section class="ys-editor" role="dialog" aria-modal="true" aria-label="자료 편집">
          <div class="top"><h2>{{labels[editing.kind]}} {{editing.id?'자료 수정':'신규 등록'}}</h2><button :disabled="busy" @click="closeEditor">닫기</button></div>
          <form @submit.prevent="saveEditor">
            <div class="formgrid">
              <label v-for="field in schemas[editing.kind].filter(f=>f[0]!=='exhibitionId')" :key="field[0]" :class="{'poster-field':['exhibitions','lectures'].includes(editing.kind)&&field[0]==='imageFileName'}">{{field[1]}}
                <select v-if="field[2]==='exhibition'" v-model="form[field[0]]"><option value="">연결 없음</option><option v-for="ex in exhibitionOptions" :key="ex.id" :value="ex.id">{{ex.item.title}}{{matchingExhibitions.some(r=>r.id===ex.id)?" · 일정 일치":""}}</option></select>
                <div v-else-if="['exhibitions','lectures'].includes(editing.kind)&&field[0]==='imageFileName'" class="poster-picker"><button type="button" :disabled="imageBusy" @click="loadImages">포스터 목록 새로고침</button><small v-if="imageBusy">불러오는 중…</small><small v-if="imageError">{{imageError}}</small><button v-if="editing.kind==='lectures'" type="button" @click="form.imageFileName=''">포스터 없음</button><small v-if="form.imageFileName">선택: {{form.imageFileName}}</small><div class="poster-options"><button v-for="img in availablePosters" :key="img.path" type="button" :class="{selected:form.imageFileName===img.name}" @click="form.imageFileName=img.name"><img :src="img.url" :alt="img.name" loading="lazy"/><small>{{img.name}}</small></button></div><small v-if="imageLoaded&&!availablePosters.length">선택 가능한 포스터가 없습니다.</small></div><input v-else v-model="form[field[0]]" :readonly="editing.kind==='works'&&['code','imageFileName'].includes(field[0])" @change="field[0]==='dateTime'&&matchLectureExhibition()" :type="field[2]||'text'" :required="(editing.kind!=='works'&&field[0]==='title')||field[0]==='startDate'||field[0]==='dateTime'"/>
              </label>
              <div v-if="previewImage" class="image-preview"><img :src="previewImage" alt="이미지 미리보기" referrerpolicy="no-referrer"/></div>
            </div>
            <p v-if="editing.status==='conflict'" class="notice error">GitHub 원본도 변경되었습니다. 편집본 유지 또는 GitHub 원본 사용을 선택하세요.</p>
            <div v-if="diffText" class="diff">{{diffText}}</div>
            <p v-if="editorError" class="notice error" role="alert">{{editorError}}</p>
            <div class="actions editor-actions">
              <button v-if="editing.status!=='clean'&&editing.status!=='conflict'" type="button" :disabled="busy" @click="revertEditor">변경 취소</button>
              <button v-if="editing.status==='conflict'" type="button" :disabled="busy" @click="revertEditor">GitHub 원본 사용</button>
              <button v-if="editing.kind==='works'" type="button" :disabled="busy" @click="clearWorkForm">정보 전체 초기화</button><button v-if="editing.kind!=='works'&&editing.id&&editing.status!=='deleted'" type="button" class="danger" :disabled="busy" @click="deleteEditor">{{cloudMode?"삭제":"삭제 예정"}}</button>
              <button class="primary" :disabled="busy" type="submit">{{editing.status==='conflict'?'편집 자료로 해결':cloudMode?'D1 저장':'임시 저장'}}</button>
            </div>
          </form>
        </section>
      </div>
    </Teleport>
  </section>
</template>

<script setup>
import {computed,ref,onMounted,onBeforeUnmount,watch} from "vue";
import OnlineRecommendations from "@/components/OnlineRecommendations.vue";
import OnlineExhibitionForm from "@/components/OnlineExhibitionForm.vue";
import {useRoute,useRouter} from "vue-router";
import {logoutAdmin} from "@/lib/googleAuth";
import {kinds,labels,initial,copy,same,fetchOriginal,reconcile,rowsFor,statsFor,editRecord,revertRecord,hasChanges,hasConflicts,exportFiles,zipFiles,restore,persist,fileName,imagePath,imageOf,kstDate} from "@/lib/adminData";

const router=useRouter(),route=useRoute();
const apiStatus=ref("확인 중");
async function checkApi(){
  try {
    const token=sessionStorage.getItem("youngsun.admin.google.idToken");
    if(!token){apiStatus.value="인증 정보 없음";return;}
    const response=await fetch("https://youngsungallery-api.evepoi.workers.dev/api/me",{
      headers:{Authorization:"Bearer "+token},credentials:"omit",cache:"no-store",redirect:"error"
    });
    if(!response.ok){apiStatus.value="인증 실패 ("+response.status+")";return;}
    const data=await response.json();
    apiStatus.value=data.authenticated===true?"인증 완료":"인증 실패";
  }catch{apiStatus.value="API 연결 실패";}
}
const dbStatus=ref(null),dbBusy=ref(false),dbMessage=ref("");
async function dbRequest(path,method="GET",body){
  const token=sessionStorage.getItem("youngsun.admin.google.idToken");
  if(!token)throw Error("다시 로그인해 주세요.");
  const response=await fetch("https://youngsungallery-api.evepoi.workers.dev"+path,{
    method,headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{}),credentials:"omit",cache:"no-store",redirect:"error"
  });
  if(!response.ok)throw Error(response.status===409?"다른 PC에서 변경되었습니다. 닫고 최신 자료를 다시 불러와 주세요.":"API HTTP "+response.status);
  return response.json();
}
async function refreshDb(){
  if(dbBusy.value)return;
  dbBusy.value=true;dbMessage.value="";
  try{dbStatus.value=await dbRequest("/api/status");}
  catch(e){dbMessage.value=e.message;}
  finally{dbBusy.value=false;}
}
async function importDb(){
  if(dbBusy.value||!dbStatus.value||dbStatus.value.initialized)return;
  dbBusy.value=true;dbMessage.value="";
  try{
    const result=await dbRequest("/api/import","POST");
    dbStatus.value=await dbRequest("/api/status");
    dbMessage.value=result.imported?"최초 자료 이전 완료":"이미 초기화되었습니다.";
  }catch(e){dbMessage.value=e.message;}
  finally{dbBusy.value=false;}
}
onMounted(checkApi);
onMounted(refreshDb);
const cloudMode=ref(false),localDrafts=ref(false),versions=ref(new Map());
const state=ref(initial()),active=ref(kinds.includes(route.query.section)?route.query.section:"exhibitions");
const onlineExhibitions=computed(()=>rowsFor(state.value,"exhibitions").filter(r=>r.status!=="deleted").map(r=>({id:r.id,title:r.item.title,image:imageOf("exhibitions",r.item)})));
const onlineWorks=computed(()=>rowsFor(state.value,"works").filter(r=>r.status!=="deleted"&&String(r.item.title||"").trim()).map(r=>({id:r.id,title:r.item.title,artist:r.item.artist,medium:r.item.medium,year:r.item.year,image:imageOf("works",r.item)})));
const view=ref(kinds.includes(route.query.section)?"records":"dashboard");
const imageCategories={exh:"포스터",spc:"특강",art:"작품"};
function imageKind(path){return path.split("/")[1]==="art"?"art":/^spc_/i.test(path.split("/").pop())?"spc":"exh"}
const uploadDate=ref("");
const uploadCategory=ref("art"),uploadInput=ref(null),uploadFile=ref(null),uploadBusy=ref(false),uploadMessage=ref(""),uploadError=ref(false);
const uploadPreview=ref(""),previewSize=ref("");
function clearPreview(){if(uploadPreview.value)URL.revokeObjectURL(uploadPreview.value);uploadPreview.value="";previewSize.value=""}
watch(uploadFile,file=>{clearPreview();if(file)uploadPreview.value=URL.createObjectURL(file)},{flush:"sync"});
onBeforeUnmount(clearPreview);
function previewLoaded(event){previewSize.value=event.target.naturalWidth+" × "+event.target.naturalHeight+" px"}
function resetUpload(){uploadFile.value=null;if(uploadInput.value)uploadInput.value.value="";uploadMessage.value="";uploadError.value=false}
function selectUpload(event){uploadFile.value=event.target.files?.[0]||null;uploadMessage.value="";uploadError.value=false}
async function uploadImage(){
  if(uploadBusy.value||imageBusy.value||!uploadFile.value)return;
  const file=uploadFile.value,category=uploadCategory.value;
  uploadError.value=false;uploadMessage.value="";
  if(!file.size||file.size>8*1024*1024||! /\.(png|jpe?g|webp)$/i.test(file.name)||(category!=="art"&&!uploadDate.value)){
    uploadError.value=true;uploadMessage.value="이미지 형식, 날짜 또는 크기(최대 8MB)를 확인해 주세요.";return;
  }
  const token=sessionStorage.getItem("youngsun.admin.google.idToken");
  if(!token){uploadError.value=true;uploadMessage.value="다시 로그인해 주세요.";return}
  uploadBusy.value=true;
  try{
    const bitmap=await createImageBitmap(file);
    let png;
    try{
      if(bitmap.width*bitmap.height>40000000)throw Error("이미지 해상도가 너무 큽니다.");
      const canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;
      canvas.getContext("2d").drawImage(bitmap,0,0);
      png=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
    }finally{bitmap.close()}
    if(!png||png.size>8*1024*1024)throw Error("PNG 변환 후 최대 8MB를 초과했습니다.");
    const body=new FormData();body.append("category",category);body.append("date",uploadDate.value);body.append("file",png,"upload.png");
    const response=await fetch("https://youngsungallery-api.evepoi.workers.dev/api/images",{method:"POST",headers:{Authorization:"Bearer "+token},body,credentials:"omit",cache:"no-store",redirect:"error"});
    const result=await response.json();
    if(!response.ok||!result.success)throw Error(response.status===409?"중복 파일 또는 GitHub 등록 충돌입니다.":response.status===401?"로그인이 만료되었습니다. 다시 로그인해 주세요.":result.error||"이미지 등록 실패");
    resetUpload();
    const savedName=result.path.split("/").pop(),savedCategory=imageKind(result.path);
    uploadMessage.value=savedName+" 등록 완료 · 커밋 "+result.commitSha.slice(0,7);
    imageCategory.value=savedCategory;imageQuery.value=savedName;imagePage.value=1;
    await loadImages();
    if(category==="art")await reload();
    if(!imageRows.value.some(x=>x.path===result.path)){
      imageRows.value=[...imageRows.value,{path:result.path,sha:result.sha,name:savedName,category:savedCategory,url:"https://raw.githubusercontent.com/youngsungallery/IMG_DB/"+result.commitSha+"/"+result.path.split("/").map(encodeURIComponent).join("/")}].sort((a,b)=>b.path.localeCompare(a.path,"ko",{numeric:true}));
      imageLoaded.value=true;
    }
  }catch(e){uploadError.value=true;uploadMessage.value=e.message||"등록 실패"}finally{uploadBusy.value=false}
}
const imageRows=ref([]),imageLoaded=ref(false),imageBusy=ref(false),imageError=ref(""),imageQuery=ref(""),imageCategory=ref("exh"),imagePage=ref(1),imageCopyMessage=ref("");
const imageFiltered=computed(()=>imageRows.value.filter(x=>x.category===imageCategory.value&&x.path.toLowerCase().includes(imageQuery.value.trim().toLowerCase())));
const imagePerPage=30;
const imagePages=computed(()=>Math.max(1,Math.ceil(imageFiltered.value.length/imagePerPage)));
const imageVisible=computed(()=>imageFiltered.value.slice((imagePage.value-1)*imagePerPage,imagePage.value*imagePerPage));
watch([imageQuery,imageCategory],()=>{imagePage.value=1});
watch(imagePages,n=>{imagePage.value=Math.min(n,imagePage.value)});
watch(view,v=>{if((v==="images"||v==="데이터 관리")&&!imageLoaded.value)loadImages()});
async function loadImages(){
  if(imageBusy.value)return;
  imageBusy.value=true;imageError.value="";
  try{
    const res=await fetch("https://api.github.com/repos/youngsungallery/IMG_DB/git/trees/main?recursive=1",{headers:{Accept:"application/vnd.github+json"},credentials:"omit",cache:"no-store"});
    if(!res.ok)throw Error("GitHub 이미지 목록 조회 실패 ("+res.status+")");
    const data=await res.json();
    if(data.truncated||!Array.isArray(data.tree))throw Error("이미지 목록이 불완전합니다.");
    imageRows.value=data.tree.filter(x=>x.type==="blob"&&x.path.startsWith("youngsungallery/")&&["art","exh"].includes(x.path.split("/")[1])&&(x.path.split("/")[1]!=="art"||/^youngsungallery\/art\/YS[0-9]+\.png$/.test(x.path))&&/\.(png|jpe?g|webp|gif|avif)$/i.test(x.path)).map(x=>({path:x.path,sha:x.sha,name:x.path.split("/").pop(),category:imageKind(x.path),url:"https://raw.githubusercontent.com/youngsungallery/IMG_DB/main/"+x.path.split("/").map(encodeURIComponent).join("/") })).sort((a,b)=>b.path.localeCompare(a.path,"ko",{numeric:true}));
    imageLoaded.value=true;
  }catch(e){imageError.value=e.message}finally{imageBusy.value=false}
}
async function mutateImage(img,method,file){
  if(uploadBusy.value||imageBusy.value)return;
  if(!img.sha){imageCopyMessage.value="목록을 새로고침해 주세요.";return}
  if(!window.confirm(img.name+(method==="DELETE"?" 삭제하시겠습니까? GitHub에 즉시 반영됩니다.":" 이미지를 교체하시겠습니까? 기존 파일명은 유지됩니다.")))return;
  uploadBusy.value=true;imageCopyMessage.value="";
  try{
    const token=sessionStorage.getItem("youngsun.admin.google.idToken");if(!token)throw Error("다시 로그인해 주세요.");
    const body=new FormData();body.append("path",img.path);body.append("sha",img.sha);
    if(file){
      if(!file.size||file.size>8*1024*1024)throw Error("최대 8MB");
      const bitmap=await createImageBitmap(file);let png;
      try{if(bitmap.width*bitmap.height>40000000)throw Error("해상도가 너무 큽니다.");const canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext("2d").drawImage(bitmap,0,0);png=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));}finally{bitmap.close()}
      if(!png||png.size>8*1024*1024)throw Error("PNG 변환 후 최대 8MB 초과");body.append("file",png,"upload.png");
    }
    const response=await fetch("https://youngsungallery-api.evepoi.workers.dev/api/images",{method,headers:{Authorization:"Bearer "+token},body,credentials:"omit",cache:"no-store",redirect:"error"});
    const result=await response.json();if(!response.ok||!result.success)throw Error(response.status===409?"사용 중인 이미지이거나 변경 충돌입니다. 자료 및 목록을 확인해 주세요.":result.error||"이미지 변경 실패");
    if(method==="DELETE")imageRows.value=imageRows.value.filter(x=>x.path!==img.path);
    else imageRows.value=imageRows.value.map(x=>x.path===img.path?{...x,sha:result.sha,url:"https://raw.githubusercontent.com/youngsungallery/IMG_DB/"+result.commitSha+"/"+img.path.split("/").map(encodeURIComponent).join("/")}:x);
    imageCopyMessage.value=img.name+" "+(method==="DELETE"?"삭제":"교체")+" 완료 · "+result.commitSha.slice(0,7);
  }catch(e){imageCopyMessage.value=e.message}finally{uploadBusy.value=false}
}
function replaceImage(img,event){const file=event.target.files?.[0];event.target.value="";if(file)mutateImage(img,"PUT",file)}
function deleteImage(img){return mutateImage(img,"DELETE")}
async function copyImage(img){try{await navigator.clipboard.writeText(img.name);imageCopyMessage.value=img.name+" 복사 완료"}catch{imageCopyMessage.value="복사 실패: "+img.name}}
function recentSchedule(k){return rowsFor(state.value,k).filter(r=>r.status!=="deleted").sort((a,b)=>String(b.item.startDate||b.item.dateTime||"").localeCompare(String(a.item.startDate||a.item.dateTime||""))).slice(0,4)}
const busy=ref(true),storageOK=ref(false),message=ref("GitHub 원본을 불러오는 중…"),isError=ref(false);
const query=ref(""),filter=ref("all"),page=ref(1),perPage=12;
const editing=ref(null),form=ref({}),editorError=ref("");
const statuses={clean:"등록 완료",new:"신규",modified:"수정",deleted:"삭제 예정",conflict:"충돌"};
const schemas={
  exhibitions:[["title","전시명"],["artistName","작가"],["cardName","전시 구분"],["startDate","시작일","date"],["endDate","종료일","date"],["imageFileName","포스터 선택"]],
  lectures:[["title","특강명"],["instructor","강사"],["dateTime","특강 일시","datetime-local"],["exhibitionId","연결 전시","exhibition"],["imageFileName","포스터 선택"]],
  works:[["code","코드"],["title","작품명"],["artist","작가"],["medium","기법"],["size","크기"],["sizeExtra","크기 (추가)"],["year","제작년도"],["purchasePrice","구입가"],["salePrice","판매가"],["owner","소장자"],["set","세트"],["receivedDate","입고일"],["imageFileName","작품 이미지 파일명"]],
};
const counts=computed(()=>Object.fromEntries(kinds.map(k=>[k,statsFor(state.value,k)])));
const canExport=computed(()=>state.value.ready&&storageOK.value&&hasChanges(state.value)&&!hasConflicts(state.value));
const filtered=computed(()=>{
  const q=query.value.trim().toLowerCase(),k=active.value;
  return rowsFor(state.value,k).filter(x=>(filter.value==="all"||filter.value===x.status)&&(!q||JSON.stringify(x.item).toLowerCase().includes(q))).sort((a,b)=>k==="works"?String(b.item.code??b.item.imageFileName??b.id).localeCompare(String(a.item.code??a.item.imageFileName??a.id),"ko",{numeric:true}):String(b.item.startDate||b.item.dateTime||"").localeCompare(String(a.item.startDate||a.item.dateTime||"")));
});
const pages=computed(()=>Math.max(1,Math.ceil(filtered.value.length/perPage)));
const visibleRows=computed(()=>filtered.value.slice((page.value-1)*perPage,page.value*perPage));
watch([query,filter,active],()=>{page.value=1});
watch(pages,n=>{page.value=Math.min(page.value,n)});
watch(()=>route.query.section,k=>{if(kinds.includes(k)&&!editing.value)selectKind(k)});
function selectKind(k){view.value="records";active.value=k;query.value="";filter.value="all";page.value=1}
function detail(v){
  if(active.value==="exhibitions")return [kstDate(v.startDate),kstDate(v.endDate)||"상설"].filter(Boolean).join(" – ");
  if(active.value==="lectures")return kstDate(v.dateTime,true);
  return [v.artist,v.year,v.medium,v.size].filter(Boolean).join(" · ");
}
function notice(text,error=false){message.value=text;isError.value=error}
async function saveState(next){state.value=await persist(next,state.value.revision)}
async function refreshOriginal(){
  if(cloudMode.value){
    const [data,meta]=await Promise.all([dbRequest("/api/records"),dbRequest("/api/envelopes")]);
    const next=initial(),v=new Map();
    for(const row of data.records){if(!kinds.includes(row.kind)||!row.id||["__proto__","constructor","prototype"].includes(row.id))throw Error("자료 ID 오류");next.base[row.kind][row.id]=row.data;v.set(JSON.stringify([row.kind,row.id]),row.version);}
    next.envelope=meta.envelope;next.worksEnvelope=meta.worksEnvelope;next.ready=true;state.value=next;versions.value=v;storageOK.value=true;
    notice("D1 자료 불러오기 완료 · 전시 "+counts.value.exhibitions.registered+"건 / 특강 "+counts.value.lectures.registered+"건 / 작품 "+counts.value.works.registered+"건");return;
  }
  const next=reconcile(state.value,await fetchOriginal());
  if(storageOK.value)await saveState(next);
  else state.value=next;
  notice("원본 불러오기 완료 · 전시 "+counts.value.exhibitions.registered+"건 / 특강 "+counts.value.lectures.registered+"건 / 작품 "+counts.value.works.registered+"건"+(hasConflicts(state.value)?" · 충돌 확인 필요":"")+(storageOK.value?"":" · 임시 저장 불가 (읽기 전용)"),!storageOK.value);
}
async function reload(){
  if(busy.value||editing.value)return;
  busy.value=true;notice(cloudMode.value?"D1 자료를 불러오는 중…":"GitHub 원본을 불러오는 중…");
  try{await refreshOriginal()}catch(e){if(cloudMode.value)storageOK.value=false;notice("원본 조회 또는 저장 실패: "+e.message+(state.value.ready?" · 기존 자료 표시 중":""),true)}
  finally{busy.value=false}
}
onMounted(async()=>{
  try{state.value=await restore();storageOK.value=true;localDrafts.value=hasChanges(state.value)}catch(e){notice("기존 임시 저장소 확인 실패: "+e.message,true);busy.value=false;return;}
  if(!localDrafts.value){cloudMode.value=true;storageOK.value=false;}
  busy.value=false;await reload();
});
const workFields=["title","artist","medium","size","sizeExtra","year","purchasePrice","salePrice","owner","set","receivedDate"];
function workHasData(item){return workFields.some(k=>item[k]!=null&&String(item[k]).trim()!=="")}
function workImageLocked(img){return img.category==="art"&&(!cloudMode.value||!storageOK.value||rowsFor(state.value,"works").some(r=>fileName(r.item)===img.name&&workHasData(r.item)))}
function clearWorkForm(){if(window.confirm("작품 정보를 모두 비울까요? 저장해야 이미지 삭제 잠금이 해제됩니다."))for(const k of workFields)form.value[k]="";}
function fieldValue(item,key,type){
  if(key==="imageFileName")return fileName(item);
  if(type==="date")return kstDate(item[key]);
  if(type==="datetime-local")return kstDate(item[key],true).replace(" ","T");
  return item[key]??"";
}
const matchingExhibitions=computed(()=>{
  const day=String(form.value.dateTime||"").slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return [];
  return rowsFor(state.value,"exhibitions").filter(r=>{
    if(r.status==="deleted")return false;
    const start=kstDate(r.item.startDate),end=kstDate(r.item.endDate);
    return !!start&&start<=day&&(!end||day<=end);
  });
});
function matchLectureExhibition(){
  if(editing.value?.kind!=="lectures")return;
  const matches=matchingExhibitions.value;
  form.value.exhibitionId=matches.length===1?matches[0].id:matches.some(r=>r.id===form.value.exhibitionId)?form.value.exhibitionId:"";
}
const exhibitionOptions=computed(()=>{
  const options=rowsFor(state.value,"exhibitions").filter(x=>x.status!=="deleted");
  const current=form.value.exhibitionId;
  if(current&&!options.some(x=>x.id===current))options.push({id:current,item:{title:"기존 연결 ("+current+")"}});
  return options;
});
const previewImage=computed(()=>{
  if(!editing.value)return "";
  const name=String(form.value.imageFileName||"").trim();
  if(name===fileName(editing.value.item))return imageOf(editing.value.kind,editing.value.item);
  if(!name||/[\\/]/.test(name))return "";
  return imagePath(editing.value.kind,name);
});
const diffText=computed(()=>{
  if(!editing.value?.id)return "";
  const ch=state.value.changes[editing.value.kind][editing.value.id];
  if(!ch)return "";
  const before=ch.original||{},after=ch.value||{};
  const diff=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(k=>!same(before[k],after[k])).map(k=>k+": "+JSON.stringify(before[k]??"—")+" → "+JSON.stringify(after[k]??"—"));
  if(ch.conflict)diff.push("현재 GitHub 원본: "+JSON.stringify(state.value.base[editing.value.kind][editing.value.id]??null,null,2));
  return diff.join("\n");
});
function commonPoster(name){return /exh_main_/i.test(name)&&!/^exh_main_\d{4}_\d{2}_\d{2}\.png$/i.test(name)}
function posterUsed(name,id,rows=rowsFor(state.value,editing.value?.kind||"exhibitions")){if(editing.value?.kind==="exhibitions"&&commonPoster(name))return false;return rows.some(r=>r.id!==id&&r.status!=="deleted"&&fileName(r.item)===name)}
const availablePosters=computed(()=>imageRows.value.filter(img=>(editing.value?.kind==="lectures"?img.category==="spc":img.path.split("/")[1]==="exh"&&/exh_main_/i.test(img.name))&&img.path.split("/").length===3&&/\.png$/i.test(img.name)&&!posterUsed(img.name,editing.value?.id)));
function openEditor(row){
  if(busy.value||!storageOK.value||!state.value.ready||(active.value==="works"&&(!row||!cloudMode.value)))return;
  const item=row?copy(row.item):{};
  editing.value={kind:active.value,id:row?.id||null,item,status:row?.status||"clean",version:row?versions.value.get(JSON.stringify([active.value,row.id])):null};
  form.value=Object.fromEntries(schemas[active.value].map(([key,,type])=>[key,fieldValue(item,key,type)]));if(active.value==='works'&&!workHasData(item))form.value.owner='영선갤러리';editorError.value="";if(["exhibitions","lectures"].includes(active.value))loadImages();if(active.value==="lectures")matchLectureExhibition();
}
function closeEditor(){editing.value=null;editorError.value=""}
async function saveCloud(method,body){
  busy.value=true;editorError.value="";
  try{await dbRequest("/api/records",method,body);}
  catch(e){editorError.value=e.message;busy.value=false;return;}
  closeEditor();
  try{await refreshOriginal();notice("D1 저장 완료");}catch(e){storageOK.value=false;notice("D1 저장 완료 · 목록 재조회 실패: "+e.message,true);}
  busy.value=false;await refreshDb();
}
async function applyEditor(next){
  busy.value=true;editorError.value="";
  try{await saveState(next);notice("변경사항 임시 저장 완료");closeEditor()}
  catch(e){editorError.value="임시 저장 실패: "+e.message}
  finally{busy.value=false}
}
async function saveEditor(){
  if(!editing.value||busy.value)return;
  const {kind,id,item:before}=editing.value,item=copy(before);
  if(kind==="lectures")matchLectureExhibition();
  try{
    for(const [key,,type] of schemas[kind]){
      if(kind==="works"&&["code","imageFileName"].includes(key))continue;
      const value=String(form.value[key]??"").trim();
      if(key==="imageFileName"){
        if(/[\\/]/.test(value))throw Error("이미지 파일명만 입력해 주세요.");
        if(value&& !/\.png$/i.test(value)&&value!==fileName(before))throw Error("PNG 이미지 파일명을 입력해 주세요.");
        if(value!==fileName(before)){
          item.imageUrl=value?imagePath(kind,value):"";
          if(kind==="works"||Object.hasOwn(before,"imageFileName"))item.imageFileName=value;
        }else if(kind==="works"&&value&&!Object.hasOwn(before,"imageFileName"))item.imageFileName=value;
        continue;
      }
      if(value===String(fieldValue(before,key,type)))continue;
      if(type==="date"||type==="datetime-local")item[key]=value?new Date(value+(type==="date"?"T00:00:00":"")+"+09:00").toISOString():null;
      else item[key]=value;
    }
    if(["exhibitions","lectures"].includes(kind)){
      const name=String(form.value.imageFileName||"").trim();
      if(!name&&kind==="exhibitions")throw Error("포스터를 선택해 주세요.");
      if(name&&posterUsed(name,id))throw Error("이미 다른 자료에 연결된 포스터입니다.");
      if(name&&name!==fileName(before)&&!availablePosters.value.some(img=>img.name===name))throw Error("포스터 목록에서 이미지를 선택해 주세요.");
      if(name&&cloudMode.value){const latest=await dbRequest("/api/records?kind="+kind);if(!(kind==="exhibitions"&&commonPoster(name))&&latest.records.some(r=>r.id!==id&&fileName(r.data)===name))throw Error("다른 자료에 이미 연결된 포스터입니다. 목록을 새로고침해 주세요.");}
    }
    if(kind!=="works"&&!String(item.title||"").trim())throw Error("자료명을 입력해 주세요.");
    if(kind==="exhibitions"&&(!item.startDate||(item.endDate&&Date.parse(item.endDate)<Date.parse(item.startDate))))throw Error("전시 기간을 확인해 주세요.");
    if(kind==="lectures"&&!item.dateTime)throw Error("특강 일시를 입력해 주세요.");
    item.id=id||crypto.randomUUID();
    if(!id){item.deleted=false;item.createdAt=new Date().toISOString()}
    if(!same(item,before))item.updatedAt=new Date().toISOString();
    if(kind==="works"&&!cloudMode.value)throw Error("D1 연결이 필요합니다.");
    if(cloudMode.value){if(id&&same(item,before)){closeEditor();return;}await saveCloud(id?"PUT":"POST",{kind,id:item.id,version:editing.value.version,data:item});return;}
    await applyEditor(editRecord(state.value,kind,item.id,item));
  }catch(e){editorError.value=e.message}
}
async function deleteEditor(){
  if(editing.value?.kind==="works")return;
  if(!editing.value||busy.value)return;
  if(!window.confirm(cloudMode.value?"이 자료를 D1에서 삭제 처리할까요?":"이 자료를 삭제 예정으로 표시할까요?"))return;
  if(cloudMode.value){const {kind,id,version}=editing.value;await saveCloud("DELETE",{kind,id,version});return;}
  await applyEditor(editRecord(state.value,editing.value.kind,editing.value.id,null));
}
async function revertEditor(){
  if(!editing.value||busy.value)return;
  await applyEditor(revertRecord(state.value,editing.value.kind,editing.value.id));
}
async function download(){
  if(!canExport.value||busy.value)return;
  busy.value=true;
  try{
    await refreshOriginal();
    if(hasConflicts(state.value))throw Error("GitHub 원본과 충돌하는 자료를 먼저 해결해 주세요.");
    const files=exportFiles(state.value),names=Object.keys(files);
    if(!names.length){notice("모든 변경사항이 GitHub에 반영되었습니다.");return}
    const url=URL.createObjectURL(zipFiles(files)),a=document.createElement("a");
    a.href=url;a.download="youngsungallery-data.zip";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    notice("내보내기 완료: "+names.join(", ")+" · 변경 상태 유지");
  }catch(e){notice("내보내기 중단: "+e.message,true)}
  finally{busy.value=false}
}
function handleLogout(){logoutAdmin();router.replace("/")}
</script>

<style scoped>
.manager,.ys-editor{color:#202221;font:14px/1.5 system-ui,sans-serif}
.manager *,.ys-editor *{box-sizing:border-box}
.top,.toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
h1{font-size:25px;margin:0}h2{font-size:17px;margin:0}p{margin:6px 0}
.muted{color:#747474;font-size:12px;overflow-wrap:anywhere}
.actions,.filters{display:flex;gap:8px;flex-wrap:wrap}
button,input,select{font:inherit}
button{background:white;border:1px solid #d5d5d3;border-radius:7px;padding:9px 14px;cursor:pointer;color:#222}
button:hover:not(:disabled){background:#eceeec}button:disabled{opacity:.45;cursor:default}
button.primary{background:#25362e;color:#fff;border-color:#25362e}button.primary:hover:not(:disabled){background:#354a3f}
button.danger{color:#a73333}
.notice{margin:18px 0;padding:11px 14px;border:1px solid #ddd;background:white;border-radius:8px;white-space:pre-wrap}
.notice.error{color:#a33333;border-color:#e5b9b9}
.tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:18px 0}
.tab{text-align:left;min-width:0;padding:16px;background:#fff;border-radius:9px;display:block}
.tab.active{border:2px solid #314a3a;padding:15px;background:#eff3ef}
.tab strong{font-size:15px;display:block}.tab .count{font-size:25px;font-weight:600;display:block;margin:7px 0}
.panel{background:#fff;border:1px solid #dededb;border-radius:10px;overflow:hidden}
.toolbar{padding:16px;border-bottom:1px solid #e3e3e1}
.filters input{width:220px;max-width:100%}
input,select{border:1px solid #d5d5d3;border-radius:6px;padding:9px;background:white;color:#222;min-width:0}
.tablewrap{overflow-x:auto}table{width:100%;min-width:570px;border-collapse:collapse;text-align:left}
th,td{padding:12px 14px;border-bottom:1px solid #ededeb;vertical-align:middle}th{font-size:12px;color:#666;background:#fafafa;font-weight:500}td:first-child{width:78px}td:last-child{white-space:nowrap;width:140px}
.thumb{width:48px;height:62px;object-fit:contain;background:#f1f1f0;border-radius:4px;display:block}
.status{font-size:12px;font-weight:600}.new{color:#247745}.modified{color:#9b641a}.deleted,.conflict{color:#b33838}.clean{color:#777}
.empty{padding:36px;text-align:center;color:#777}.pager{padding:12px;display:flex;justify-content:center;align-items:center;gap:12px}
.ys-editor-overlay{position:fixed;inset:0;background:#0007;display:flex;align-items:center;justify-content:center;padding:14px;z-index:100}
.ys-editor{width:min(720px,100%);max-height:92vh;overflow:auto;background:white;border-radius:12px;padding:23px}
.formgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin:18px 0}
.formgrid label{display:flex;flex-direction:column;gap:5px;font-size:13px}.image-preview{grid-column:1/-1}.image-preview img{display:block;max-width:100%;max-height:240px;object-fit:contain}
.diff{background:#f7f7f6;border-radius:7px;padding:12px;max-height:180px;overflow:auto;white-space:pre-wrap;font-size:12px;overflow-wrap:anywhere}
.editor-actions{justify-content:flex-end;margin-top:18px}.bottom{margin:14px 0}
@media(max-width:650px){.tabs{gap:5px}.tab{padding:10px}.tab.active{padding:9px}.tab strong{font-size:13px}.tab .muted{font-size:10px}.tab .count{font-size:20px}.toolbar{padding:10px}th,td{padding:8px}.formgrid{grid-template-columns:1fr}.top .actions{width:100%}.top .actions button{flex:1}.filters input{width:100%}}
.admin-shell{display:grid;grid-template-columns:190px minmax(0,1fr);gap:20px;align-items:start}
.sidebar{display:flex;flex-direction:column;gap:5px;background:#fff;border:1px solid #dededb;border-radius:10px;padding:12px;position:sticky;top:12px}
.sidebar button{text-align:left;border:0;background:transparent;padding:11px 12px}
.sidebar button.selected{background:#e9efeb;color:#25362e;font-weight:700}
.nav-caption{font-size:11px;color:#777;margin:12px 10px 4px}
.workspace{min-width:0;background:#f5f6f5;border-radius:10px;padding:18px}
.dashboard{display:grid;gap:16px}.summary-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.summary-card{text-align:left;display:grid;gap:8px;padding:18px}.summary-card strong{font-size:28px}.summary-card small{color:#747474}
.dashboard-panel{padding:18px}.schedule-group h3{font-size:13px;color:#666}.schedule-row{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid #eee}.schedule-row span{color:#666;font-size:12px}
@media(max-width:900px){.admin-shell{grid-template-columns:150px minmax(0,1fr);gap:10px}.workspace{padding:10px}}

/* Gallery admin studio */
.manager,.ys-editor{font-family:system-ui,-apple-system,"Noto Sans KR",sans-serif;color:#26332e;font-size:14px}
.manager{--ink:#263b32;--line:#e4e6df;--paper:#f7f7f2;background:var(--paper);padding:24px;border-radius:18px}
.manager>.top{padding:4px 0 20px;border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:13px}.brand-mark{display:grid;place-items:center;width:48px;height:48px;border-radius:12px;background:#263b32;color:#fff;font:22px Georgia,serif;letter-spacing:-2px}
.brand h1{font-size:19px;letter-spacing:1.4px;font-weight:650}.brand p{margin:3px 0 0;letter-spacing:1px;font-size:10px}
.manager button,.ys-editor button{border-radius:8px;transition:background .15s,border-color .15s;color:#26332e}
.manager button:focus-visible,.ys-editor button:focus-visible,.manager input:focus-visible,.ys-editor input:focus-visible,.manager select:focus-visible,.ys-editor select:focus-visible{outline:2px solid #688b77;outline-offset:2px}
.manager button.primary,.ys-editor button.primary{background:#263b32;color:white;border-color:#263b32}
.manager>.notice{margin:12px 0 8px;padding:9px 12px;background:transparent;border:0;color:#66736a;font-size:12px}.manager>.notice.error{background:#fff0ee;color:#a33333}
.connection-strip{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;background:white;border:1px solid var(--line);border-radius:10px;margin-bottom:22px;font-size:12px;color:#53645a}
.connection-strip button{margin-left:auto;padding:5px 10px;font-size:11px}.connection-dot{width:8px;height:8px;border-radius:50%;background:#b78c47}.connection-dot.online{background:#47825b}.strip-separator{width:1px;height:12px;background:var(--line)}
.admin-shell{grid-template-columns:184px minmax(0,1fr);gap:24px}.sidebar{background:#263b32;border:0;border-radius:12px;padding:15px 10px;gap:4px;top:16px}
.sidebar button{color:#dce5df;padding:11px 13px;font-size:13px}.sidebar button:hover:not(:disabled){background:#3c5247;color:white}.sidebar button.selected{background:#f0f2e9;color:#263b32;font-weight:700}.nav-caption{color:#a9bdb0;font-size:10px;letter-spacing:1px;margin:15px 12px 5px}
.workspace{background:transparent;padding:0;border-radius:0}.dashboard{gap:20px}.workspace-heading h2{font-size:27px;letter-spacing:-1px;margin:4px 0}.eyebrow{font-size:10px;letter-spacing:2px;color:#77877a;font-weight:700}
.summary-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.summary-card{border:1px solid var(--line);border-radius:12px;background:#fff;padding:18px 15px;gap:10px;min-width:0}.summary-card span{font-size:12px;color:#59685e}.summary-card strong{font-size:34px;line-height:1.2;font-weight:550;letter-spacing:-1px;color:#263b32;font-variant-numeric:tabular-nums}.summary-card small{font-size:11px;overflow-wrap:anywhere}.summary-card:hover:not(:disabled){background:#f0f4ee;border-color:#9eafa1}
.panel{border:1px solid var(--line);border-radius:12px;background:#fff}.dashboard-panel{padding:22px}.dashboard-panel h2,.toolbar h2{font-size:18px;letter-spacing:-.5px}.schedule-group{margin-top:18px}.schedule-group h3{color:#52665a;font-size:12px;border-bottom:1px solid var(--line);padding-bottom:9px}.schedule-row{padding:13px 0;align-items:center}.schedule-row strong{font-weight:550}.schedule-row span{white-space:nowrap}.system-panel{margin:16px 0;padding:0 14px 12px}.system-panel .toolbar{padding:14px 0}
.toolbar{padding:20px}.filters{align-items:center}.filters input{width:190px}input,select{border-color:#dfe3dc;border-radius:8px;padding:10px 12px}.tablewrap th{background:#f6f7f3;color:#657269;font-weight:600}.tablewrap td{padding:13px 14px}.tablewrap tbody tr:hover{background:#fafbf8}.thumb{width:52px;height:68px;border-radius:6px}.status{display:inline-block;padding:4px 9px;border-radius:20px;background:#eef1eb;white-space:nowrap}.status.new{background:#e7f3e8}.status.modified{background:#fff1dc}.status.deleted,.status.conflict{background:#fce8e6}.pager{padding:16px;color:#69776e;font-size:12px}
.ys-editor-overlay{background:#15251dcc;backdrop-filter:blur(3px)}.ys-editor{border-radius:16px;padding:28px;box-shadow:0 20px 80px #0003}.ys-editor .top{padding-bottom:15px;border-bottom:1px solid #e4e6df}.ys-editor h2{font-size:21px}.formgrid{gap:18px}.formgrid label{font-weight:550;color:#53645a}.editor-actions{padding-top:15px;border-top:1px solid #e4e6df}
@media(max-width:1200px){.summary-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:900px){.manager{padding:14px}.admin-shell{grid-template-columns:145px minmax(0,1fr);gap:14px}.sidebar{padding:10px 7px}.workspace{padding:0}.toolbar{padding:14px}.schedule-row{flex-wrap:wrap}}
@media(prefers-reduced-motion:reduce){.manager button,.ys-editor button{transition:none}}

.status-bar{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;background:#fff;border:1px solid #e4e6df;border-radius:10px;padding:12px 16px;margin:0 0 20px}
.status-info{min-width:0;flex:1}.status-items{display:flex;align-items:center;gap:16px;flex-wrap:wrap;font-size:12px;color:#42564a}.health{display:inline-flex;align-items:center;gap:6px}.health i{width:7px;height:7px;border-radius:50%;background:#b78c47}.health i.ok{background:#47825b}.pending{font-variant-numeric:tabular-nums;color:#66736a;border-left:1px solid #e4e6df;padding-left:14px}.pending.waiting{color:#9b641a}.status-message{margin:5px 0 0;color:#748078;font-size:11px;overflow-wrap:anywhere}.status-message.error{color:#a33333}.status-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.status-actions button{display:inline-flex;align-items:center;gap:7px;font-size:12px;padding:8px 12px;white-space:nowrap}.manager{padding-top:4px}

.sidebar .status-bar{display:flex;flex-direction:column;align-items:stretch;gap:10px;margin:18px 0 0;padding:12px 8px 4px;background:transparent;border:0;border-top:1px solid #50665a;border-radius:0}
.sidebar .status-items{display:flex;flex-direction:column;align-items:flex-start;gap:8px;color:#dce5df;font-size:11px}
.sidebar .pending{border:0;padding:0;color:#dce5df}.sidebar .pending.waiting{color:#f3ce8e}
.sidebar .status-message{color:#b6c8bc;font-size:10px;line-height:1.6;margin-top:10px}.sidebar .status-message.error{color:#ffc4bd}
.sidebar .status-actions{display:grid;gap:5px}.sidebar .status-actions button{justify-content:center;border:1px solid #60776a;color:#e4eee7;background:transparent;padding:7px 5px;font-size:11px}.sidebar .status-actions button.primary{background:#e8eee5;color:#263b32;border-color:#e8eee5}.sidebar .status-actions button.primary:hover:not(:disabled){background:#fff;color:#263b32}
.sidebar{max-height:calc(100vh - 100px);overflow-y:auto}
.image-toolbar{padding:0 0 14px}.image-filters{margin:16px 0}.image-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px}.image-card{min-width:0;display:flex;flex-direction:column;gap:7px;border:1px solid #e4e6df;border-radius:10px;padding:10px;background:white}.image-card a{display:block;background:#f4f5f1;border-radius:6px;overflow:hidden}.image-card img{display:block;width:100%;height:150px;object-fit:contain}.image-card strong{font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.image-card small{font-size:11px;color:#748078}.image-card button{font-size:11px;padding:6px;margin-top:auto}
.image-upload{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:16px;border:1px solid #e4e6df;border-radius:10px;background:#f7f7f2;margin:12px 0 18px}.image-upload>div{flex:1;min-width:160px}.image-upload p{margin:4px 0 0;font-size:12px}.image-upload input{max-width:100%;min-width:0}.image-upload .upload-hint{flex-basis:100%}.upload-error{color:#a33333}
.image-actions{display:flex;gap:6px;align-items:center}.image-actions>*{flex:1}.image-replace{position:relative;overflow:hidden;text-align:center;border:1px solid #d8ded7;border-radius:6px;padding:6px;cursor:pointer}.image-replace input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}.image-actions button{color:#a33333}
.image-upload{display:grid;grid-template-columns:minmax(160px,240px) minmax(0,1fr);align-items:start;gap:20px}.image-upload .upload-preview{min-width:0;height:240px;display:flex;align-items:center;justify-content:center;background:#eceee8;border:1px solid #e0e3db;border-radius:8px;overflow:hidden;color:#68756b;font-size:13px}.upload-preview img{width:100%;height:100%;object-fit:contain}.image-upload .upload-fields{min-width:0;display:flex;flex-direction:column;align-items:stretch;gap:10px}.upload-fields .preview-meta{display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere}.preview-meta small{color:#68756b}@media(max-width:760px){.image-upload{grid-template-columns:1fr}}
.image-category-menu{display:flex;gap:8px;align-items:center}.image-category-menu button{min-width:80px;padding:9px 16px;border:1px solid #dce2d9;background:#fff;color:#263b32;border-radius:6px;font-weight:600}.image-category-menu button.selected{background:#263b32;color:#fff;border-color:#263b32}
.poster-picker{display:flex;flex-direction:column;gap:8px}.poster-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;max-height:280px;overflow:auto}.poster-options button{min-width:0;padding:5px;border:1px solid #ddd;background:white;border-radius:5px}.poster-options button.selected{border:2px solid #263b32;background:#e4eee5}.poster-options img{width:100%;height:100px;object-fit:contain}.poster-options small{display:block;overflow-wrap:anywhere;font-size:10px}
.formgrid .poster-field{grid-column:1/-1;min-width:0}.poster-field .poster-options{grid-template-columns:repeat(auto-fill,minmax(105px,1fr));width:100%;max-height:320px}.poster-field .poster-picker{width:100%}
.works-table{overflow-x:auto}.works-table table{min-width:1450px;border-collapse:collapse}.works-table th,.works-table td{border:1px solid #dedfd9;padding:8px 10px;font-size:12px;white-space:nowrap}.works-table th{background:#eef0eb}.works-table td:nth-child(3),.works-table td:nth-child(5){white-space:normal;min-width:150px;max-width:260px}.works-table .work-price{text-align:right;font-variant-numeric:tabular-nums}.works-table .thumb{width:48px;height:48px;object-fit:contain}.works-table tbody tr:nth-child(even){background:#f8f9f6}
</style>
