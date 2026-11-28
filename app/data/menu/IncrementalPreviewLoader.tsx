import {loadIncrementalPreview} from '@/lib/incremental-preview-server';
import IncrementalPreview from './IncrementalPreview';
export default async function IncrementalPreviewLoader(){
 let data=null;
 try{data=await loadIncrementalPreview();}catch{}
 return data?<IncrementalPreview initialData={data}/>:<IncrementalPreview initialError/>;
}
