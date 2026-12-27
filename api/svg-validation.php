<?php
declare(strict_types=1);
// Independent native static SVG validator. No DTD, entity expansion, network,
// external references or raw author markup. This file is not linked until approved.
function zs_svg_fail(string $label='Unsupported or unsafe canonical SVG.'): never {throw new InvalidArgumentException($label);}
const ZS_SVG_NUMBER='[-+]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][-+]?[0-9]+)?';
function zs_svg_num(string $value,float $min=-1000000,float $max=1000000): string {
    if(!preg_match('/\A'.ZS_SVG_NUMBER.'\z/D',$value)||str_starts_with($value,'+')||!is_finite((float)$value)||(float)$value<$min||(float)$value>$max)zs_svg_fail('Invalid bounded SVG number.');return $value;
}
function zs_svg_list(string $value,int $minCount,int $maxCount,float $min=-1000000,float $max=1000000): array {
    $values=explode(' ',$value);if(count($values)<$minCount||count($values)>$maxCount)zs_svg_fail('Invalid SVG numeric list length.');foreach($values as $v)zs_svg_num($v,$min,$max);return $values;
}
function zs_svg_path(string $value): string {
    if($value===''||strlen($value)>80000)zs_svg_fail('Invalid SVG path length.');
    preg_match_all('/[MmZzLlHhVvCcSsQqTtAa]|'.ZS_SVG_NUMBER.'/',$value,$matches);$tokens=$matches[0];if(count($tokens)>20000||!in_array($tokens[0]??'',['M','m'],true))zs_svg_fail('Invalid SVG path command.');
    $arity=['M'=>2,'L'=>2,'H'=>1,'V'=>1,'C'=>6,'S'=>4,'Q'=>4,'T'=>2,'A'=>7,'Z'=>0];$out=[];$cmd=null;$args=[];
    $flush=function()use(&$cmd,&$args,&$out,$arity){if($cmd===null)return;$kind=strtoupper($cmd);$count=$arity[$kind];if($count===0?count($args)!==0:(!count($args)||count($args)%$count!==0))zs_svg_fail('Incomplete SVG path arguments.');if($kind==='A')for($i=0;$i<count($args);$i+=7){if((float)$args[$i]<0||(float)$args[$i+1]<0||!in_array($args[$i+3],['0','1'],true)||!in_array($args[$i+4],['0','1'],true))zs_svg_fail('Invalid SVG arc.');}$out[]=$cmd.implode(' ',$args);$args=[];};
    foreach($tokens as $token){if(strlen($token)===1&&isset($arity[strtoupper($token)])){$flush();$cmd=$token;}else{$args[]=zs_svg_num($token);}}$flush();
    if(implode(' ',$out)!==$value)zs_svg_fail('SVG path is not canonical.');return $value;
}
function zs_svg_transform(string $value): string {
    preg_match_all('/(matrix|translate|scale|rotate|skewX|skewY)\(([^()]*)\)/',$value,$matches,PREG_SET_ORDER);if(!count($matches)||count($matches)>32)zs_svg_fail('Invalid SVG transform.');$arity=['matrix'=>[6],'translate'=>[1,2],'scale'=>[1,2],'rotate'=>[1,3],'skewX'=>[1],'skewY'=>[1]];$out=[];
    foreach($matches as $m){$args=zs_svg_list($m[2],1,6);if(!in_array(count($args),$arity[$m[1]],true))zs_svg_fail('Invalid transform argument count.');$out[]=$m[1].'('.implode(' ',$args).')';}if(implode(' ',$out)!==$value)zs_svg_fail('SVG transform is not canonical.');return $value;
}
function zs_svg_attr(string $tag,string $key,string $value): string {
    $common=['fill','stroke','fill-opacity','stroke-opacity','opacity','stroke-width','stroke-linecap','stroke-linejoin','stroke-miterlimit','stroke-dasharray','stroke-dashoffset','fill-rule','clip-rule','transform','vector-effect'];
    $shape=['svg'=>['xmlns','viewBox','width','height','preserveAspectRatio'],'g'=>[],'path'=>['d'],'rect'=>['x','y','width','height','rx','ry'],'circle'=>['cx','cy','r'],'ellipse'=>['cx','cy','rx','ry'],'line'=>['x1','y1','x2','y2'],'polyline'=>['points'],'polygon'=>['points'],'title'=>[],'desc'=>[]];
    if($value===''||strlen($value)>80000||preg_match('/[<>&"\']/',$value)||(!in_array($key,$shape[$tag],true)&&(!in_array($key,$common,true)||in_array($tag,['title','desc'],true))))zs_svg_fail('Unsupported SVG attribute.');
    if($key==='xmlns'){if($tag!=='svg'||$value!=='http://www.w3.org/2000/svg')zs_svg_fail();return $value;}
    if($key==='viewBox'){$a=zs_svg_list($value,4,4);if((float)$a[2]<=0||(float)$a[3]<=0)zs_svg_fail('Invalid SVG viewBox.');return $value;}
    if($key==='preserveAspectRatio'){if(!preg_match('/\A(?:none|x(?:Min|Mid|Max)Y(?:Min|Mid|Max)(?: (?:meet|slice))?)\z/D',$value))zs_svg_fail();return $value;}
    if($key==='d')return zs_svg_path($value);
    if($key==='points'){if(count(zs_svg_list($value,4,20000))%2!==0)zs_svg_fail('Invalid SVG points.');return $value;}
    if($key==='transform')return zs_svg_transform($value);
    if(in_array($key,['fill','stroke'],true)){if(!preg_match('/\A(?:none|currentColor|transparent|#[0-9a-fA-F]{3}|#[0-9a-fA-F]{4}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|[a-zA-Z]{3,24})\z/D',$value))zs_svg_fail('Unsupported SVG paint.');return $value;}
    if(in_array($key,['fill-opacity','stroke-opacity','opacity'],true))return zs_svg_num($value,0,1);
    if($key==='stroke-dasharray'){if($value!=='none')zs_svg_list($value,1,128,0,1000000);return $value;}
    $choice=['stroke-linecap'=>['butt','round','square'],'stroke-linejoin'=>['miter','round','bevel'],'fill-rule'=>['nonzero','evenodd'],'clip-rule'=>['nonzero','evenodd'],'vector-effect'=>['none','non-scaling-stroke']];
    if(isset($choice[$key])){if(!in_array($value,$choice[$key],true))zs_svg_fail();return $value;}
    if($tag==='svg'&&in_array($key,['width','height'],true)){zs_svg_num(str_ends_with($value,'px')?substr($value,0,-2):$value,0.001,100000);return $value;}
    return zs_svg_num($value,in_array($key,['width','height','r','rx','ry','stroke-width','stroke-miterlimit'],true)?0:-1000000,1000000);
}
function zs_svg_node(DOMElement $node,int $depth,int &$count,?string $parent): string {
    $tag=$node->localName;$allowed=['svg','g','path','rect','circle','ellipse','line','polyline','polygon','title','desc'];if(++$count>1024||$depth>=32||$node->namespaceURI!=='http://www.w3.org/2000/svg'||$node->prefix!==''&&!is_null($node->prefix)||!in_array($tag,$allowed,true)||($parent===null&&$tag!=='svg')||($parent!==null&&($tag==='svg'||!in_array($parent,['svg','g'],true))))zs_svg_fail('Invalid SVG hierarchy.');
    $attrs=[];if($tag==='svg')$attrs['xmlns']='http://www.w3.org/2000/svg';
    foreach($node->attributes as $attribute){$key=$attribute->nodeName;if($key==='xmlns'){if($tag!=='svg'||$attribute->value!==$attrs['xmlns'])zs_svg_fail();continue;}if($attribute->namespaceURI!==null&&$attribute->namespaceURI!==''||count($attrs)>=32||isset($attrs[$key]))zs_svg_fail('Invalid SVG attribute namespace.');$attrs[$key]=zs_svg_attr($tag,$key,$attribute->value);}
    if(($tag==='svg'&&!isset($attrs['viewBox']))||($tag==='path'&&!isset($attrs['d']))||(in_array($tag,['polyline','polygon'],true)&&!isset($attrs['points'])))zs_svg_fail('Incomplete SVG geometry.');
    ksort($attrs,SORT_STRING);$at='';foreach($attrs as $key=>$v)$at.=' '.$key.'="'.$v.'"';
    $content='';foreach($node->childNodes as $child){if($child instanceof DOMElement){$content.=zs_svg_node($child,$depth+1,$count,$tag);}elseif($child instanceof DOMText&&in_array($tag,['title','desc'],true)){$content.=$child->nodeValue;}else zs_svg_fail('Unsupported SVG content.');}
    if(in_array($tag,['title','desc'],true)){if(strlen($content)>4000)zs_svg_fail('SVG description too long.');$content=preg_replace('/\s+/u',' ',trim($content))??'';}
    return '<'.$tag.$at.(($content!==''||$tag==='svg')?'>'.$content.'</'.$tag.'>':'/>');
}
function validate_canonical_svg_data(mixed $data): string {
    $prefix='data:image/svg+xml;base64,';$maximum=131072;if(!is_string($data)||!str_starts_with($data,$prefix)||strlen($data)>strlen($prefix)+(int)ceil($maximum/3)*4)zs_svg_fail('Invalid SVG data URL.');
    $encoded=substr($data,strlen($prefix));$bytes=base64_decode($encoded,true);if($bytes===false||base64_encode($bytes)!==$encoded||strlen($bytes)<1||strlen($bytes)>$maximum||!preg_match('//u',$bytes)||preg_match('/[&\x00-\x08\x0b\x0c\x0e-\x1f\x7f]|<!|<\?|xmlns:/',$bytes)||substr_count($bytes,'xmlns="http://www.w3.org/2000/svg"')!==1)zs_svg_fail('Invalid canonical SVG data.');
    $previous=libxml_use_internal_errors(true);try{$doc=new DOMDocument('1.0','UTF-8');$doc->resolveExternals=false;$doc->substituteEntities=false;$doc->validateOnParse=false;if(!$doc->loadXML($bytes,LIBXML_NONET|LIBXML_NOERROR|LIBXML_NOWARNING)||$doc->doctype!==null||!$doc->documentElement)zs_svg_fail('Invalid SVG XML.');$count=0;$canonical=zs_svg_node($doc->documentElement,0,$count,null);if($canonical!==$bytes)zs_svg_fail('SVG data is not canonical static geometry.');return $bytes;}finally{libxml_clear_errors();libxml_use_internal_errors($previous);}
}