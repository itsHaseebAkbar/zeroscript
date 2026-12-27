<?php
declare(strict_types=1);
/* Component metadata is validated against actual materialized layers. Called
 * after ordinary page validation, before storage/backup acceptance. */
function component_id(mixed $v): string {
    if(!is_string($v)||!preg_match('/\A[A-Za-z0-9_-]{1,120}\z/D',$v)||in_array($v,['__proto__','prototype','constructor'],true))invalid_project('Invalid component identity.');
    return $v;
}
function component_fields(stdClass $v,array $required,array $optional=[]): void {
    $keys=array_keys(get_object_vars($v));foreach($required as $k)if(!property_exists($v,$k))invalid_project('Missing component field.');
    foreach($keys as $k)if(!in_array($k,array_merge($required,$optional),true))invalid_project('Unknown component field.');
}
function component_copy(mixed $v): mixed {return json_decode(json_encode($v,JSON_THROW_ON_ERROR),false,32,JSON_THROW_ON_ERROR);}
function component_equal(mixed $a,mixed $b): bool {
    if((is_int($a)||is_float($a))&&(is_int($b)||is_float($b)))return (float)$a===(float)$b;
    if($a instanceof stdClass&&$b instanceof stdClass){$av=get_object_vars($a);$bv=get_object_vars($b);if(count($av)!==count($bv))return false;foreach($av as $k=>$v)if(!array_key_exists($k,$bv)||!component_equal($v,$bv[$k]))return false;return true;}
    if(is_array($a)&&is_array($b)){if(count($a)!==count($b))return false;foreach($a as $k=>$v)if(!array_key_exists($k,$b)||!component_equal($v,$b[$k]))return false;return true;}
    return $a===$b;
}
function component_node(stdClass $n,array $catalog,array $bp): void {
    component_id($n->id??null);$type=text_value($n->type??null,'Component layer type',128);text_value($n->name??null,'Component layer name',255);
    validate_element_catalogue($n,$type,$catalog);if(function_exists('validate_widget_content'))validate_widget_content($n,$type,$catalog);validate_responsive_overrides($n,$type,$bp);
    foreach(['x','y','z'] as $k)number_value($n->$k??null,$k,-1000000,1000000);foreach(['w','h'] as $k)number_value($n->$k??null,$k,0.01,100000);number_value($n->rotation??null,'Rotation',-360000,360000);
    object_value($n->style??null,'Component layer style');$c=object_value($n->content??null,'Component layer content');
    if(isset($c->text))text_value($c->text,'Component text',1024*1024,true);if(isset($c->src))safe_url($c->src,'Component media',true,$type==='video'||($catalog['widgetFields'][$type]['src']['video']??false));if(isset($c->poster))safe_url($c->poster,'Component poster',true);if(isset($c->href))safe_url($c->href,'Component link',false);
    if(!property_exists($n,'parentId'))invalid_project('Missing component layer parent.');if($n->parentId!==null)component_id($n->parentId);
}
function component_definition(stdClass $d,array $catalog,array $bp,?stdClass $settings=null): array {
    component_fields($d,['id','name','sourcePageId','sourceRootId','rootId','nodes']);component_id($d->id);component_id($d->sourcePageId);component_id($d->sourceRootId);$root=component_id($d->rootId);if($d->sourceRootId!==$root)invalid_project('Component master root mismatch.');text_value($d->name,'Component name',100);
    if(!is_array($d->nodes)||count($d->nodes)<1||count($d->nodes)>128)invalid_project('Invalid component layer count.');
    $map=[];foreach($d->nodes as $raw){$n=object_value($raw,'Component layer');component_node($n,$catalog,$bp);if(isset($map[$n->id]))invalid_project('Duplicate component source layer.');$map[$n->id]=$n;}
    validate_container_variant_tree(array_values($map),$settings);validate_widget_source_tree(array_values($map),$catalog,true);validate_reveal_tree(array_values($map));if(!isset($map[$root])||($map[$root]->parentId!==null&&isset($map[$map[$root]->parentId])))invalid_project('Invalid component root ancestry.');
    foreach($map as $key=>$node){$at=$node;$seen=[];while($at->id!==$root){if(isset($seen[$at->id])||count($seen)>=16)invalid_project('Cyclic or deep component hierarchy.');$seen[$at->id]=true;$parent=$at->parentId;if(!is_string($parent)||!isset($map[$parent])||$map[$parent]->type!=='container')invalid_project('Missing component parent container.');$at=$map[$parent];}}
    return $map;
}
function component_patch(stdClass $patch,stdClass $source,array $bp): void {
    component_fields($patch,[],['name','content','style','responsiveOverrides']);
    if(property_exists($patch,'name'))text_value($patch->name,'Override name',100);
    foreach(['content','style'] as $field)if(property_exists($patch,$field)){foreach(get_object_vars(object_value($patch->$field,'Component override')) as $k=>$v){if(!property_exists($source->$field,$k))invalid_project('Unknown component override property.');$old=$source->$field->$k;$same=(is_string($old)&&is_string($v))||(is_bool($old)&&is_bool($v))||((is_int($old)||is_float($old))&&(is_int($v)||is_float($v)));if(!$same)invalid_project('Incompatible component override type.');if(is_string($v))text_value($v,'Component override',20000,true);elseif(is_int($v)||is_float($v))number_value($v,'Component override',-1000000,1000000);}}
    if(property_exists($patch,'responsiveOverrides')){$test=(object)['responsiveOverrides'=>$patch->responsiveOverrides];validate_responsive_overrides($test,$source->type,$bp);}
}
function component_merge(stdClass $n,?stdClass $patch): void {
    if(!$patch)return;
    if(property_exists($patch,'name'))$n->name=$patch->name;
    foreach(['content','style'] as $field)if(property_exists($patch,$field))$n->$field=(object)array_merge(get_object_vars($n->$field),get_object_vars($patch->$field));
    if(property_exists($patch,'responsiveOverrides')){$n->responsiveOverrides=component_copy($n->responsiveOverrides??(object)[]);foreach(get_object_vars($patch->responsiveOverrides) as $key=>$value){$old=$n->responsiveOverrides->$key??(object)[];$merged=(object)array_merge(get_object_vars($old),get_object_vars($value));$merged->geometry=(object)array_merge(get_object_vars($old->geometry??(object)[]),get_object_vars($value->geometry??(object)[]));$merged->style=(object)array_merge(get_object_vars($old->style??(object)[]),get_object_vars($value->style??(object)[]));$n->responsiveOverrides->$key=$merged;}}
}
function component_offset(stdClass $n,float $dx,float $dy):void {
    foreach(['responsiveOverrides','overrides','responsive'] as $field){$map=$n->$field??null;if(!$map instanceof stdClass)continue;foreach(get_object_vars($map) as $patch){if(!$patch instanceof stdClass)continue;$g=($patch->geometry??null) instanceof stdClass?$patch->geometry:$patch;foreach(['x'=>$dx,'y'=>$dy] as $key=>$delta)if(is_int($g->$key??null)||is_float($g->$key??null)){$g->$key+=$delta;number_value($g->$key,'Responsive component position',-1000000,1000000);}}}
}
function component_href(mixed $href,stdClass $map):mixed {if(is_string($href)&&str_starts_with($href,'#')){$key=substr($href,1);if(property_exists($map,$key))return '#'.$map->$key;}return $href;}
function component_remap(stdClass $n,stdClass $map):void {
    foreach(['href','secondaryHref','href2','href3'] as $key)if(property_exists($n->content,$key))$n->content->$key=component_href($n->content->$key,$map);
    $index=['navigation'=>1,'prebuilt-navbar'=>1,'breadcrumbs'=>1,'menu-disclosure'=>1,'pagination'=>1,'sitemap-links'=>2,'split-action'=>1,'mega-menu'=>2,'center-logo-nav'=>2,'utility-header'=>2,'sidebar-menu'=>2,'collapsible-rail'=>2,'locale-links'=>2,'quick-navigation'=>1,'alphabet-index'=>1,'local-context-menu'=>1,'speed-dial'=>1,'drawer-navigation'=>1,'overlay-navigation'=>1,'bottom-navigation'=>1,'guided-tour'=>1,'press-quotes'=>2][$n->type]??null;
    if($index!==null&&is_string($n->content->itemsText??null))$n->content->itemsText=implode("\n",array_map(function($line)use($map,$index){$cells=explode('|',$line);if(!isset($cells[$index]))return $line;$href=trim($cells[$index]);$next=component_href($href,$map);if($next===$href)return $line;$cells[$index]=str_replace($href,$next,$cells[$index]);return implode('|',$cells);},explode("\n",$n->content->itemsText)));
}
function validate_component_project(stdClass $p,array $catalog,array $bp):void {
    $defs=$p->componentDefinitions??[];$instances=$p->componentInstances??[];
    if(!is_array($defs)||count($defs)>64||!is_array($instances)||count($instances)>100)invalid_project('Component capacity exceeded.');
    $pages=[];$global=[];$used=[];$sourceIds=[];$definitions=[];$sum=0;
    foreach($p->pages as $page){$global[$page->id]=true;$nodes=[];foreach($page->elements as $n){$nodes[$n->id]=$n;$global[$n->id]=true;}$pages[$page->id]=$nodes;}
    foreach($defs as $raw){$d=object_value($raw,'Component definition');$nodes=component_definition($d,$catalog,$bp,$p->settings??null);$sum+=count($nodes);foreach($nodes as $key=>$node){if(isset($sourceIds[$key]))invalid_project('Master source overlaps another definition.');$sourceIds[$key]=true;}if($sum>2048||isset($global[$d->id]))invalid_project('Duplicate or excessive component definition.');$global[$d->id]=true;$definitions[$d->id]=[$d,$nodes];}
    foreach($instances as $raw){$i=object_value($raw,'Component instance');component_fields($i,['id','componentId','pageId','nodeMap','overrides']);$iid=component_id($i->id);$cid=component_id($i->componentId);$pageId=component_id($i->pageId);if(isset($global[$iid])||!isset($definitions[$cid])||!isset($pages[$pageId]))invalid_project('Invalid linked component identity.');$global[$iid]=true;[$d,$source]=$definitions[$cid];$page=$pages[$pageId];$map=object_value($i->nodeMap,'Component node mapping');$overrides=object_value($i->overrides,'Component overrides');
        if(count(get_object_vars($map))!==count($source))invalid_project('Invalid linked component mapping.');$local=[];
        foreach(get_object_vars($map) as $key=>$value){$value=component_id($value);if(!isset($source[$key])||!isset($page[$value])||isset($local[$value])||isset($used[$value])||isset($sourceIds[$value]))invalid_project('Invalid or overlapping linked component mapping.');$local[$value]=true;$used[$value]=$iid;}
        foreach(get_object_vars($overrides) as $key=>$patch){if(!isset($source[$key]))invalid_project('Unknown component override layer.');component_patch(object_value($patch,'Component override'),$source[$key],$bp);}
        $root=$page[$map->{$d->rootId}];$base=$source[$d->rootId];$parent=$root->parentId;if($parent!==null&&(isset($local[$parent])||!isset($page[$parent])||$page[$parent]->type!=='container'))invalid_project('Component instance parent cycle.');
        number_value($root->x,'Component root x',-100000,100000);number_value($root->y,'Component root y',-100000,100000);if(!is_int($root->z)||$root->z<0||$root->z>100000)invalid_project('Component root z is invalid.');
        foreach($page as $n)if($n->parentId!==null&&isset($local[$n->parentId])&&!isset($local[$n->id]))invalid_project('External child attached to linked component.');
        foreach($source as $key=>$original){$expected=component_copy($original);component_merge($expected,$overrides->$key??null);$expected->id=$map->$key;
            if($key===$d->rootId){component_offset($expected,(float)$root->x-(float)$base->x,(float)$root->y-(float)$base->y);foreach(['x','y','z','parentId'] as $k)$expected->$k=$root->$k;}
            else $expected->parentId=$map->{$original->parentId};
            component_remap($expected,$map);component_node($expected,$catalog,$bp);
            if(!component_equal($expected,$page[$expected->id]))invalid_project('Linked component contains untracked edits.');
        }
    }
    // A second pass catches instances nested into another instance regardless
    // of input ordering and protects source definitions from linked roots.
    foreach($instances as $i){[$d]=$definitions[$i->componentId];$root=$pages[$i->pageId][$i->nodeMap->{$d->rootId}];if($root->parentId!==null&&isset($used[$root->parentId]))invalid_project('Nested linked components are not supported.');}
    foreach($definitions as [$d])if(isset($used[$d->sourceRootId]))invalid_project('A linked instance cannot be a master source.');
}


